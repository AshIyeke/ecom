-- OUD & ORIGIN · 1/10 · Keep the old shop's tables as legacy_*, add extensions,
-- enums and shared helper functions.
-- The old tables are renamed (not dropped) so their data stays available.

-- ---------------------------------------------------------------------------
-- Legacy tables: rename and stop old functions from writing to them
-- ---------------------------------------------------------------------------
alter table if exists public.cart_items  rename to legacy_cart_items;
alter table if exists public.carts       rename to legacy_carts;
alter table if exists public.order_items rename to legacy_order_items;
alter table if exists public.orders      rename to legacy_orders;
alter table if exists public.reviews     rename to legacy_reviews;
alter table if exists public.products    rename to legacy_products;
alter table if exists public.categories  rename to legacy_categories;

-- Card data must never be stored (Paystack holds it).
alter table if exists public.profiles      drop column if exists billing_address;
alter table if exists public.legacy_orders drop column if exists billing_address;

-- The old order RPCs and the per-user cart trigger target legacy tables.
drop function if exists public.create_order_with_items(uuid, numeric, jsonb);
drop function if exists public.create_order_with_items(uuid, numeric, jsonb, jsonb, jsonb);
drop trigger if exists on_auth_user_created_cart on auth.users;
drop function if exists public.handle_new_user_cart() cascade;
drop function if exists public.set_product_slug() cascade;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
-- pg_trgm is already installed in schema public on this project.
create extension if not exists pg_trgm;
create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.shelf as enum ('own', 'designer');
create type public.product_type as enum ('perfume', 'body_mist', 'hair_mist', 'sample', 'set', 'gift_box');
create type public.made_for as enum ('everyone', 'women', 'men');
create type public.publish_status as enum ('draft', 'published', 'archived');
create type public.stock_status as enum ('in_stock', 'low_stock', 'sold_out');
create type public.stock_reason as enum (
  'received', 'sold', 'returned', 'damaged', 'tester', 'decanted', 'transferred', 'count', 'reserved_release'
);
create type public.order_status as enum (
  'awaiting_payment', 'paid', 'packed', 'ready_to_collect', 'with_rider',
  'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'
);
create type public.payment_method as enum ('card', 'bank_transfer', 'ussd', 'wallet', 'pay_later', 'pay_on_delivery', 'gift_card', 'store_credit');
create type public.payment_status as enum ('pending', 'success', 'failed', 'abandoned', 'reversed');
create type public.return_status as enum ('requested', 'approved', 'declined', 'received', 'refunded', 'written_off');
create type public.refund_destination as enum ('card', 'store_credit', 'original_method', 'bank_transfer');
create type public.discount_type as enum ('percent', 'fixed', 'free_delivery', 'discovery_credit', 'first_order', 'store_credit', 'referral');
create type public.channel as enum ('email', 'sms', 'whatsapp');
create type public.outbox_status as enum ('queued', 'sent', 'failed', 'skipped');
create type public.review_status as enum ('pending', 'published', 'hidden');
create type public.po_status as enum ('draft', 'sent', 'paid', 'in_transit', 'received', 'cancelled');
create type public.batch_source as enum ('purchase_order', 'production');
create type public.bundle_kind as enum ('layering', 'discovery_fixed', 'discovery_pick', 'gift_box');
create type public.gift_card_status as enum ('scheduled', 'active', 'used', 'expired', 'cancelled');
create type public.booking_status as enum ('requested', 'confirmed', 'completed', 'cancelled', 'no_show');

-- ---------------------------------------------------------------------------
-- Staff roles: owner / manager / fulfilment, kept in the existing roles table.
-- sync_user_role_to_metadata (existing trigger) copies role_name into
-- auth.users.raw_app_meta_data.role, which the app and RLS read.
-- ---------------------------------------------------------------------------
create unique index if not exists roles_role_name_key on public.roles (role_name);
insert into public.roles (role_name) values ('owner'), ('manager'), ('fulfilment'), ('user')
on conflict (role_name) do nothing;

-- Current staff role from the JWT. Legacy 'admin' counts as owner.
create or replace function public.staff_role()
returns text
language sql
stable
set search_path = ''
as $$
  select case coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() ->> 'user_role')
    when 'admin' then 'owner'
    when 'owner' then 'owner'
    when 'manager' then 'manager'
    when 'fulfilment' then 'fulfilment'
    else null
  end;
$$;

create or replace function public.is_staff(allowed text[] default array['owner', 'manager', 'fulfilment'])
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.staff_role() = any (allowed);
$$;

-- Kept for existing callers; now means "owner".
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.staff_role() = 'owner';
$$;

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Immutable unaccent wrapper so it can be used in indexes.
create or replace function public.f_unaccent(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, $1);
$$;

-- Audit log: every staff change, who and when.
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_role text,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);
create index audit_log_created_idx on public.audit_log (created_at desc);
