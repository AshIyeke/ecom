-- OUD & ORIGIN · 5/10 · Bag (signed-in or guest), orders and lines, status history,
-- payments + webhook idempotency, refunds, deliveries.

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  guest_token text unique,                    -- httpOnly cookie for guests
  email text,
  phone text,
  marketing_consent boolean not null default false,
  gift jsonb not null default '{}'::jsonb,    -- {wrap, message, hide_prices, recipient:{name, phone}, send_date}
  discount_code text,
  free_samples uuid[] not null default '{}',  -- chosen 2 ml samples (product ids)
  abandoned_notified_at timestamptz,
  converted_order_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or guest_token is not null)
);
create unique index carts_one_open_per_user on public.carts (user_id) where converted_order_id is null and user_id is not null;
create trigger carts_updated_at before update on public.carts
  for each row execute function public.set_updated_at();

create table public.cart_lines (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid references public.variants (id) on delete cascade,
  bundle_id uuid references public.bundles (id) on delete cascade,
  bundle_variant_ids uuid[] not null default '{}', -- chosen items for layering / pick-your-own
  qty integer not null default 1 check (qty > 0 and qty <= 20),
  engraving text,
  created_at timestamptz not null default now(),
  check ((variant_id is not null) <> (bundle_id is not null))
);
create index cart_lines_cart_idx on public.cart_lines (cart_id);
create unique index cart_lines_unique_variant on public.cart_lines (cart_id, variant_id) where variant_id is not null;

-- Touch the cart when its lines change (abandoned-bag timing).
create or replace function public.touch_cart()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.carts set updated_at = now(), abandoned_notified_at = null
  where id = coalesce(new.cart_id, old.cart_id);
  return null;
end;
$$;
create trigger cart_lines_touch after insert or update or delete on public.cart_lines
  for each row execute function public.touch_cart();

create sequence public.order_number_seq start 10600;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('OO-' || nextval('public.order_number_seq')::text),
  user_id uuid references auth.users (id) on delete set null,
  cart_id uuid references public.carts (id) on delete set null,
  email text not null,
  phone text,
  first_name text,
  last_name text,
  status public.order_status not null default 'awaiting_payment',
  subtotal_ngn integer not null default 0,
  discount_ngn integer not null default 0,
  delivery_fee_ngn integer not null default 0,
  gift_wrap_ngn integer not null default 0,
  extras_ngn integer not null default 0,      -- engraving etc.
  gift_card_ngn integer not null default 0,   -- paid by gift card
  total_ngn integer not null default 0,       -- amount to pay through the gateway
  vat_included_ngn integer not null default 0,
  currency text not null default 'NGN',
  discount_code text,
  delivery_method text not null,              -- settings.delivery.methods[].id
  delivery_zone text,
  delivery_date date,
  delivery_window text,
  address jsonb,                              -- snapshot
  gift jsonb not null default '{}'::jsonb,
  free_samples text[] not null default '{}',  -- product slugs
  payment_method public.payment_method,
  payment_reference text,
  whatsapp_updates boolean not null default false,
  sms_updates boolean not null default false,
  customer_note text,
  staff_notes text,
  source text not null default 'web' check (source in ('web', 'pos', 'whatsapp', 'admin')),
  placed_at timestamptz not null default now(),
  paid_at timestamptz,
  packed_at timestamptz,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  expires_at timestamptz,                     -- unpaid orders auto-cancel at this time
  pick_list_printed_at timestamptz,
  packed_photo_path text,                     -- proof for disputes
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, placed_at desc);
create index orders_status_idx on public.orders (status, placed_at desc);
create index orders_email_idx on public.orders (lower(email));
create index orders_phone_idx on public.orders (phone);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.carts add constraint carts_converted_order_fk
  foreign key (converted_order_id) references public.orders (id) on delete set null;
alter table public.stock_movements add constraint stock_movements_order_fk
  foreign key (order_id) references public.orders (id) on delete set null;
alter table public.stock_reservations add constraint stock_reservations_order_fk
  foreign key (order_id) references public.orders (id) on delete cascade;
alter table public.conversations add constraint conversations_order_fk
  foreign key (order_id) references public.orders (id) on delete set null;
alter table public.loyalty_ledger add constraint loyalty_ledger_order_fk
  foreign key (order_id) references public.orders (id) on delete set null;
alter table public.referrals add constraint referrals_order_fk
  foreign key (first_order_id) references public.orders (id) on delete set null;

create table public.order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.variants (id) on delete set null,
  bundle_id uuid references public.bundles (id) on delete set null,
  parent_line_id uuid references public.order_lines (id) on delete cascade, -- items inside a bundle
  product_slug text,
  sku text,
  name text not null,
  size_ml numeric(6, 1),
  unit_price_ngn integer not null,
  list_unit_price_ngn integer,                -- full price before bundle discount (receipt)
  qty integer not null check (qty > 0),
  line_total_ngn integer not null,
  is_free_sample boolean not null default false,
  engraving text,
  batch_id uuid references public.batches (id) on delete set null,
  qty_returned integer not null default 0
);
create index order_lines_order_idx on public.order_lines (order_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status,
  kind text not null default 'status' check (kind in ('status', 'note', 'payment', 'delivery', 'message', 'refund')),
  note text,
  actor_id uuid references auth.users (id) on delete set null,
  actor_kind text not null default 'system' check (actor_kind in ('system', 'customer', 'staff', 'gateway', 'courier')),
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete set null,
  gift_card_purchase_id uuid,
  provider text not null default 'paystack',
  reference text not null unique,
  channel text,                               -- card, bank_transfer, ussd …
  amount_ngn integer not null,
  fees_ngn integer,
  status public.payment_status not null default 'pending',
  transfer_account jsonb,                     -- one-time account for bank transfer
  raw jsonb,
  verified_at timestamptz,
  settled_at timestamptz,
  settlement_reference text,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.webhook_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_key text not null,                    -- provider event id or event+reference
  event_type text,
  payload jsonb not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  unique (provider, event_key)
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  return_id uuid,                             -- FK added with returns
  amount_ngn integer not null check (amount_ngn > 0),
  destination public.refund_destination not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'processed', 'failed')),
  provider_reference text,
  store_credit_code text,
  reason text,
  working_days smallint,
  created_by uuid references auth.users (id) on delete set null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  method text not null,
  courier text,
  courier_reference text,
  tracking_url text,
  rider_first_name text,
  rider_phone text,
  booked_at timestamptz,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  attempts smallint not null default 0,
  failed_reason text,
  proof_photo_path text,
  created_at timestamptz not null default now()
);
create index deliveries_order_idx on public.deliveries (order_id);
