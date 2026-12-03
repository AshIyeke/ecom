-- OUD & ORIGIN · 3/10 · Inventory (per variant per location, every movement has a
-- reason), batches, reservations, suppliers, purchase orders, production runs,
-- customer sourcing requests.

create table public.locations (
  id text primary key,                       -- 'warehouse', 'atelier'
  name text not null,
  address text,
  is_pickup_point boolean not null default false,
  sells_in_store boolean not null default false,
  sort smallint not null default 0
);

create table public.stock_levels (
  variant_id uuid not null references public.variants (id) on delete cascade,
  location_id text not null references public.locations (id),
  on_hand integer not null default 0 check (on_hand >= 0),
  updated_at timestamptz not null default now(),
  primary key (variant_id, location_id)
);

-- Suppliers and purchase orders (designer stock).
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text check (kind in ('authorised_distributor', 'wholesaler', 'brand', 'component', 'other')),
  country text,
  contact_name text,
  email text,
  phone text,
  terms text,
  lead_time_days smallint,
  brands_covered text[] not null default '{}',
  vetted_at date,
  vetting_notes text,
  rating smallint check (rating between 1 and 5),
  fill_rate numeric(5, 2),
  defect_rate numeric(5, 2),
  status text not null default 'active' check (status in ('prospect', 'active', 'paused', 'dropped')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger suppliers_updated_at before update on public.suppliers
  for each row execute function public.set_updated_at();

create table public.supplier_documents (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers (id) on delete cascade,
  kind text,                                 -- 'registration', 'invoice', 'authorisation'
  storage_path text not null,
  note text,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,               -- 'PO-0001'
  supplier_id uuid not null references public.suppliers (id),
  status public.po_status not null default 'draft',
  currency text not null default 'NGN',
  fx_rate_to_ngn numeric(12, 4) not null default 1,
  deposit_ngn integer not null default 0,
  freight_ngn integer not null default 0,
  duty_ngn integer not null default 0,
  clearing_ngn integer not null default 0,
  other_costs_ngn integer not null default 0,
  ordered_at date,
  expected_at date,
  received_at timestamptz,
  tracking text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger purchase_orders_updated_at before update on public.purchase_orders
  for each row execute function public.set_updated_at();

create table public.po_lines (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders (id) on delete cascade,
  variant_id uuid not null references public.variants (id),
  qty_ordered integer not null check (qty_ordered > 0),
  qty_received integer not null default 0,
  unit_cost numeric(12, 2) not null,         -- in PO currency
  landed_unit_cost_ngn integer               -- filled on receipt
);

-- Own perfume production runs.
create table public.production_runs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                 -- 'PR-07-2024'
  product_id uuid not null references public.products (id),
  harvest_id text references public.harvests (id),
  fill_date date,
  units integer,
  nafdac_number text,
  stability_tested boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

-- A batch ties units to their source: a PO line or a production run.
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.variants (id) on delete cascade,
  code text not null,                        -- brand batch code or our batch
  source public.batch_source not null,
  po_line_id uuid references public.po_lines (id) on delete set null,
  production_run_id uuid references public.production_runs (id) on delete set null,
  harvest_id text references public.harvests (id),
  received_at timestamptz not null default now(),
  units integer not null default 0,
  decant_date date,
  photos text[] not null default '{}',
  unique (variant_id, code)
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.variants (id) on delete cascade,
  location_id text not null references public.locations (id),
  qty integer not null,                      -- + in, - out
  reason public.stock_reason not null,
  batch_id uuid references public.batches (id) on delete set null,
  order_id uuid,                             -- FK added after orders exists
  return_id uuid,
  po_id uuid references public.purchase_orders (id) on delete set null,
  staff_id uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index stock_movements_variant_idx on public.stock_movements (variant_id, created_at desc);

-- Movements drive stock_levels. Never update stock_levels directly.
create or replace function public.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.stock_levels (variant_id, location_id, on_hand)
  values (new.variant_id, new.location_id, greatest(new.qty, 0))
  on conflict (variant_id, location_id)
  do update set on_hand = public.stock_levels.on_hand + new.qty, updated_at = now();
  return new;
end;
$$;
create trigger stock_movements_apply after insert on public.stock_movements
  for each row execute function public.apply_stock_movement();

-- Stock held for unpaid orders (released on payment or expiry).
create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,                    -- FK added after orders exists
  variant_id uuid not null references public.variants (id) on delete cascade,
  qty integer not null check (qty > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index stock_reservations_variant_idx on public.stock_reservations (variant_id, expires_at);

-- Monthly stock counts.
create table public.stock_counts (
  id uuid primary key default gen_random_uuid(),
  location_id text not null references public.locations (id),
  status text not null default 'open' check (status in ('open', 'closed')),
  started_by uuid references auth.users (id) on delete set null,
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  notes text
);
create table public.stock_count_lines (
  count_id uuid not null references public.stock_counts (id) on delete cascade,
  variant_id uuid not null references public.variants (id) on delete cascade,
  expected integer not null,
  counted integer,
  primary key (count_id, variant_id)
);

-- Availability = on hand across locations minus live reservations.
-- Runs with the owner's rights so shoppers see availability net of reservations
-- (it exposes counts only, never who reserved).
create or replace view public.variant_availability
as
select
  v.id as variant_id,
  v.product_id,
  coalesce(sl.on_hand, 0) as on_hand,
  coalesce(r.reserved, 0) as reserved,
  greatest(coalesce(sl.on_hand, 0) - coalesce(r.reserved, 0), 0) as available,
  case
    when coalesce(sl.on_hand, 0) - coalesce(r.reserved, 0) <= 0 then 'sold_out'::public.stock_status
    when coalesce(sl.on_hand, 0) - coalesce(r.reserved, 0) < v.reorder_point then 'low_stock'::public.stock_status
    else 'in_stock'::public.stock_status
  end as stock_status
from public.variants v
left join (
  select variant_id, sum(on_hand)::int as on_hand from public.stock_levels group by variant_id
) sl on sl.variant_id = v.id
left join (
  select variant_id, sum(qty)::int as reserved
  from public.stock_reservations
  where expires_at > now()
  group by variant_id
) r on r.variant_id = v.id;

-- Customers asking for products we do not stock.
create table public.sourcing_requests (
  id uuid primary key default gen_random_uuid(),
  brand text,
  product_name text not null,
  size_ml numeric(6, 1),
  user_id uuid references auth.users (id) on delete set null,
  email text,
  phone text,
  channel public.channel,
  demand_count integer not null default 1,
  status text not null default 'open' check (status in ('open', 'sourcing', 'ordered', 'declined', 'fulfilled')),
  po_id uuid references public.purchase_orders (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
