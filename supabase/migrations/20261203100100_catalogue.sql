-- OUD & ORIGIN · 2/10 · Catalogue: families, brands, harvests, products, variants,
-- images, bundles (layering, discovery, gift boxes), collections.
-- Money is integer naira. Prices on the shelf include VAT.

create table public.families (
  id text primary key,                       -- 'oud-smoky'
  name text not null unique,                 -- 'Oud & Smoky'
  gem text not null,                         -- '#4A2A1A'
  story text,
  key_notes text[] not null default '{}',
  sort smallint not null default 0
);

create table public.brands (
  slug text primary key,                     -- 'tom-ford'
  name text not null unique,
  country text,
  founded smallint,
  founded_note text,
  intro text,
  image_url text,
  image_credit text,
  is_own boolean not null default false,
  default_shelf public.shelf not null default 'designer',
  status public.publish_status not null default 'published',
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger brands_updated_at before update on public.brands
  for each row execute function public.set_updated_at();

-- Own perfumes only: where and when the raw material was harvested.
create table public.harvests (
  id text primary key,                       -- 'assam-2019'
  batch text,                                -- '07'
  region text not null,
  country text not null,
  harvest_year smallint,
  rested_years smallint,
  bottles integer,
  grower text,
  material text default 'agarwood',
  status text not null default 'bottled' check (status in ('bottled', 'resting', 'planned')),
  bottling_year smallint,
  story text,
  image_url text,
  open_question text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,                 -- 'smoked-agarwood-07', 'tom-ford--oud-wood'
  shelf public.shelf not null,
  brand_slug text not null references public.brands (slug) on update cascade,
  name text not null,
  number text,                               -- house number '07'
  display_name text,                         -- 'Smoked Agarwood | 07'
  collection text,                           -- brand's own line, eg 'Private Blend'
  type public.product_type not null default 'perfume',
  concentration text,
  family_id text references public.families (id),
  key_notes text[] not null default '{}',
  notes jsonb not null default '{}'::jsonb,  -- {top:[], heart:[], base:[]}
  made_for public.made_for not null default 'everyone',
  occasions text[] not null default '{}',    -- Finder: 'Every day','Office','Evenings out','Special occasions'
  intensity smallint check (intensity between 1 and 3), -- 1 close to skin, 2 noticed, 3 fills the room
  seasons text[] not null default '{}',
  mood_words text[] not null default '{}',
  story text,
  hook text,                                 -- one-line card note
  heat_note text,                            -- how it wears in Lagos heat
  layering_tip text,
  nose text,
  harvest_id text references public.harvests (id),
  ingredients text,                          -- own perfumes label
  allergens text,
  nafdac_number text,
  status public.publish_status not null default 'published',
  is_bestseller boolean not null default false,
  bestseller_rank smallint,
  is_new boolean not null default false,
  sourcing_on_request boolean not null default false,
  preorder boolean not null default false,
  from_price_ngn integer,                    -- maintained by trigger
  rating_avg numeric(3, 2),
  rating_count integer not null default 0,
  official_url text,
  data_source text,
  notes_source text,
  price_source text,
  seo_title text,
  seo_description text,
  search_text text generated always as (
    lower(coalesce(name, '') || ' ' || coalesce(display_name, '') || ' ' || coalesce(collection, '') || ' '
      || coalesce(concentration, '') || ' ' || replace(brand_slug, '-', ' '))
  ) stored,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_shelf_idx on public.products (shelf, status);
create index products_brand_idx on public.products (brand_slug);
create index products_family_idx on public.products (family_id);
create index products_type_idx on public.products (type);
create index products_search_trgm on public.products using gin (search_text public.gin_trgm_ops);
create index products_notes_gin on public.products using gin (key_notes);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  alt text,
  credit text,
  sort smallint not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  size_ml numeric(6, 1),
  label text,                                 -- '2 ml sample', '100 ml'
  price_ngn integer not null check (price_ngn >= 0),
  sale_price_ngn integer check (sale_price_ngn >= 0),
  sale_starts_at timestamptz,
  sale_ends_at timestamptz,
  cost_ngn integer,                           -- landed cost, staff only
  list_price numeric(10, 2),
  list_currency text,
  is_sample boolean not null default false,
  barcode text,
  reorder_point integer not null default 5,
  status public.publish_status not null default 'published',
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index variants_product_idx on public.variants (product_id);
create trigger variants_updated_at before update on public.variants
  for each row execute function public.set_updated_at();

-- Price right now (sale price inside its window, else the shelf price).
create or replace function public.variant_price(v public.variants)
returns integer
language sql
stable
set search_path = ''
as $$
  select case
    when v.sale_price_ngn is not null
      and (v.sale_starts_at is null or v.sale_starts_at <= now())
      and (v.sale_ends_at is null or v.sale_ends_at > now())
    then v.sale_price_ngn
    else v.price_ngn
  end;
$$;

-- Keep products.from_price_ngn = lowest full-bottle price (samples excluded unless only samples).
create or replace function public.refresh_from_price()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p
  set from_price_ngn = (
    select coalesce(
      min(public.variant_price(v)) filter (where not v.is_sample),
      min(public.variant_price(v))
    )
    from public.variants v
    where v.product_id = pid and v.status = 'published'
  )
  where p.id = pid;
  return null;
end;
$$;
create trigger variants_from_price after insert or update or delete on public.variants
  for each row execute function public.refresh_from_price();

-- Price history (pricing workflow: every change logged with a reason).
create table public.price_changes (
  id bigint generated always as identity primary key,
  variant_id uuid not null references public.variants (id) on delete cascade,
  old_price_ngn integer,
  new_price_ngn integer,
  old_sale_price_ngn integer,
  new_sale_price_ngn integer,
  reason text,
  actor_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.log_price_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.price_ngn is distinct from old.price_ngn
     or new.sale_price_ngn is distinct from old.sale_price_ngn then
    insert into public.price_changes (variant_id, old_price_ngn, new_price_ngn, old_sale_price_ngn, new_sale_price_ngn, actor_id)
    values (new.id, old.price_ngn, new.price_ngn, old.sale_price_ngn, new.sale_price_ngn, auth.uid());
  end if;
  return new;
end;
$$;
create trigger variants_price_log after update on public.variants
  for each row execute function public.log_price_change();

-- Bundles: layering pairs (mist + own perfume at a %), discovery sets, gift boxes.
create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,                  -- 'vanilla-smoked', 'house-set', 'pick-five'
  kind public.bundle_kind not null,
  name text not null,
  description text,
  discount_pct numeric(5, 2),                 -- layering: 10
  fixed_price_ngn integer,                    -- discovery sets: 45000
  vials smallint,
  vial_ml numeric(4, 1),
  credit_ngn integer,                         -- discovery credit (defaults to price)
  credit_days smallint,                       -- 60
  contents_note text,
  image_url text,
  status public.publish_status not null default 'published',
  price_status text,                          -- 'draft price'
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger bundles_updated_at before update on public.bundles
  for each row execute function public.set_updated_at();

create table public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles (id) on delete cascade,
  variant_id uuid not null references public.variants (id) on delete cascade,
  role text not null check (role in ('mist', 'perfume', 'vial', 'item', 'alternate_mist')),
  qty smallint not null default 1,
  sort smallint not null default 0
);
create index bundle_items_bundle_idx on public.bundle_items (bundle_id);

-- "Layer it with" suggestions on product pages (product ↔ product).
create table public.layering_pairs (
  product_id uuid not null references public.products (id) on delete cascade,
  pairs_with uuid not null references public.products (id) on delete cascade,
  note text,
  sort smallint not null default 0,
  primary key (product_id, pairs_with)
);

-- Curated collections (Owambe, Rainy season, Office safe).
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  intro text,
  hero_image_url text,
  lead_product_id uuid references public.products (id) on delete set null,
  limited boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  target_size smallint,
  status public.publish_status not null default 'draft',
  sort smallint not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger collections_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

create table public.collection_items (
  collection_id uuid not null references public.collections (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  note text,
  sort smallint not null default 0,
  primary key (collection_id, product_id)
);
