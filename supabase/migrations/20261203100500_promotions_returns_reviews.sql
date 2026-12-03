-- OUD & ORIGIN · 6/10 · Discount codes and offers, gift cards (Phase 2), returns,
-- reviews, atelier bookings (Phase 2), event / corporate enquiries (Phase 3).

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                  -- stored upper-case
  type public.discount_type not null,
  value numeric(12, 2) not null default 0,    -- naira for fixed, percent for percent
  min_order_ngn integer,
  max_discount_ngn integer,
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer,
  max_uses_per_customer integer default 1,
  uses integer not null default 0,
  first_order_only boolean not null default false,
  applies_to jsonb not null default '{}'::jsonb, -- {shelves:[], brands:[], product_ids:[]}
  user_id uuid references auth.users (id) on delete cascade, -- personal codes (credit, referral)
  email text,
  origin_order_id uuid references public.orders (id) on delete set null, -- discovery credit source
  note text,
  active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.discount_codes (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  email text,
  amount_ngn integer not null,
  created_at timestamptz not null default now(),
  unique (code_id, order_id)
);

-- Automatic offers (free sample with order, launch-week offer, free delivery over X).
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('free_sample', 'free_delivery', 'percent', 'fixed', 'gift_with_purchase')),
  value numeric(12, 2),
  min_order_ngn integer,
  conditions jsonb not null default '{}'::jsonb,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

-- Gift cards (Phase 2 pages; table now so data seeds).
create table public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                  -- 'OOGC-7Q4M-K2LD'
  amount_ngn integer not null check (amount_ngn > 0),
  balance_ngn integer not null check (balance_ngn >= 0),
  design text check (design in ('Ink', 'Peach', 'Bottle')),
  purchaser_id uuid references auth.users (id) on delete set null,
  purchaser_email text,
  recipient_name text,
  recipient_email text,
  recipient_phone text,
  message text,
  send_on date,
  sent_at timestamptz,
  expires_at date,
  status public.gift_card_status not null default 'active',
  order_id uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.gift_card_ledger (
  id bigint generated always as identity primary key,
  gift_card_id uuid not null references public.gift_cards (id) on delete cascade,
  amount_ngn integer not null,                -- + issue, - spend
  order_id uuid references public.orders (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.payments add constraint payments_gift_card_fk
  foreign key (gift_card_purchase_id) references public.gift_cards (id) on delete set null;

-- Returns.
create sequence public.return_number_seq start 2100;

create table public.returns (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('RT-' || nextval('public.return_number_seq')::text),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  email text,
  reason text not null,
  reason_detail text,
  kind text not null default 'change_of_mind' check (kind in ('change_of_mind', 'damaged', 'leaking', 'wrong_item', 'counterfeit_concern', 'other')),
  condition text not null default 'unopened' check (condition in ('unopened', 'opened', 'damaged')),
  method text not null default 'atelier' check (method in ('atelier', 'rider_pickup')),
  method_fee_ngn integer not null default 0,
  refund_to public.refund_destination not null default 'card',
  status public.return_status not null default 'requested',
  decision_note text,
  drop_off_by date,
  pickup_at timestamptz,
  refund_ngn integer,
  received_check jsonb,                       -- sealed?, batch code matches?, notes
  outcome text check (outcome in ('restock', 'write_off')),
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  declined_at timestamptz,
  received_at timestamptz,
  refunded_at timestamptz,
  handled_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index returns_order_idx on public.returns (order_id);
create index returns_user_idx on public.returns (user_id);
create trigger returns_updated_at before update on public.returns
  for each row execute function public.set_updated_at();

create table public.return_lines (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.returns (id) on delete cascade,
  order_line_id uuid not null references public.order_lines (id) on delete cascade,
  qty integer not null default 1 check (qty > 0)
);
create table public.return_photos (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references public.returns (id) on delete cascade,
  storage_path text not null,                 -- private bucket 'return-photos'
  created_at timestamptz not null default now()
);
create table public.return_events (
  id bigint generated always as identity primary key,
  return_id uuid not null references public.returns (id) on delete cascade,
  from_status public.return_status,
  to_status public.return_status not null,
  note text,
  actor_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.refunds add constraint refunds_return_fk
  foreign key (return_id) references public.returns (id) on delete set null;
alter table public.stock_movements add constraint stock_movements_return_fk
  foreign key (return_id) references public.returns (id) on delete set null;

-- Reviews.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  author_name text,
  verified boolean not null default false,
  stars smallint not null check (stars between 1 and 5),
  longevity text,                             -- 'all day', '4 to 6 hours'
  projection text,                            -- 'close to skin', 'noticed in a room', 'fills the room'
  season text,
  title text,
  body text,
  status public.review_status not null default 'pending',
  featured boolean not null default false,
  staff_reply text,
  staff_reply_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews (product_id, status);
create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

create or replace function public.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p
  set rating_avg = s.avg_stars, rating_count = s.n
  from (
    select round(avg(stars)::numeric, 2) as avg_stars, count(*)::int as n
    from public.reviews where product_id = pid and status = 'published'
  ) s
  where p.id = pid;
  return null;
end;
$$;
create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_product_rating();

-- Atelier bookings: consultation or engraving (Phase 2).
create table public.atelier_bookings (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('consultation', 'engraving', 'collection')),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text,
  phone text,
  starts_at timestamptz not null,
  minutes smallint not null default 30,
  fee_ngn integer not null default 0,
  credited_to_order_id uuid references public.orders (id) on delete set null,
  status public.booking_status not null default 'requested',
  notes text,
  created_at timestamptz not null default now()
);
create index atelier_bookings_time_idx on public.atelier_bookings (starts_at);

-- Events, weddings and corporate gifting enquiries (Phase 3).
create table public.event_enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('corporate', 'wedding', 'event', 'wholesale', 'other')),
  name text not null,
  company text,
  email text not null,
  phone text,
  event_date date,
  quantity integer,
  budget_ngn integer,
  message text,
  status text not null default 'new' check (status in ('new', 'quoted', 'won', 'lost')),
  created_at timestamptz not null default now()
);
