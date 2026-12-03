-- OUD & ORIGIN · 4/10 · Customers: profiles, addresses, consent (NDPA), wishlist,
-- stock alerts, Finder results, newsletter, contact form, sign-in code tries,
-- loyalty and referrals (off at launch), support conversations.

-- profiles: reshape the existing table (id = auth.users.id).
alter table public.profiles alter column phone type text using phone::text;
alter table public.profiles
  add column if not exists customer_number text unique,         -- 'cus_001'
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists email text,
  add column if not exists birthday date,
  add column if not exists marketing_consent jsonb not null
    default '{"email": false, "sms": false, "whatsapp": false}'::jsonb,
  add column if not exists order_updates jsonb not null
    default '{"email": true, "sms": false, "whatsapp": false}'::jsonb,
  add column if not exists scent_profile jsonb,
  add column if not exists loyalty_points integer not null default 0,
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references auth.users (id) on delete set null,
  add column if not exists staff_notes text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;
alter table public.profiles drop column if exists shipping_address;
create index if not exists profiles_email_idx on public.profiles (lower(email));
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Every consent change is recorded (lawful basis for marketing).
create table public.consent_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  email text,
  phone text,
  channel public.channel,
  purpose text not null default 'marketing' check (purpose in ('marketing', 'order_updates', 'cookies')),
  granted boolean not null,
  detail jsonb,                               -- cookie categories etc.
  source text,                                -- 'checkout', 'account', 'newsletter', 'cookie_banner'
  created_at timestamptz not null default now()
);
create index consent_log_user_idx on public.consent_log (user_id, created_at desc);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home',
  recipient_name text,
  phone text,
  street text not null,
  area text,                                  -- district / area, eg 'Lekki Phase 1'
  lga text,
  state text not null,
  country text not null default 'Nigeria',
  landmark text,
  zone text check (zone in ('same-day', 'next-day', 'nationwide', 'worldwide')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- Lagos areas → delivery zone (same-day vs next-day). Edited in admin settings.
create table public.delivery_areas (
  id uuid primary key default gen_random_uuid(),
  state text not null,
  lga text,
  area text not null,
  zone text not null check (zone in ('same-day', 'next-day', 'nationwide', 'worldwide')),
  active boolean not null default true,
  unique (state, area)
);

create table public.wishlist_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.variants (id) on delete set null,
  notify_back_in_stock boolean not null default true,
  notify_price_drop boolean not null default true,
  price_when_saved_ngn integer,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- "Notify me" for sold-out items (signed in or guest).
create table public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.variants (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  email text,
  phone text,
  channel public.channel not null default 'email',
  kind text not null default 'back_in_stock' check (kind in ('back_in_stock', 'price_drop', 'low_stock')),
  status text not null default 'pending' check (status in ('pending', 'sent', 'cancelled')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  check (user_id is not null or email is not null or phone is not null)
);
create index stock_alerts_pending_idx on public.stock_alerts (variant_id, status);

-- Fragrance Finder answers and results (saved or shared by link).
create table public.finder_results (
  id uuid primary key default gen_random_uuid(),
  share_token text not null unique default encode(extensions.gen_random_bytes(9), 'hex'),
  user_id uuid references auth.users (id) on delete set null,
  anon_token text,
  answers jsonb not null,
  profile_words text[] not null default '{}',
  top_product_id uuid references public.products (id) on delete set null,
  alternate_ids uuid[] not null default '{}',
  reasons text[] not null default '{}',
  saved boolean not null default false,
  ordered boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'subscribed', 'unsubscribed')),
  topics text[] not null default '{}',
  token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  source text,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  topic text,
  order_number text,
  message text not null,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'new' check (status in ('new', 'open', 'replied', 'closed')),
  created_at timestamptz not null default now()
);

-- Sign-in code tries (3 per code, 10 minutes).
create table public.otp_attempts (
  email text primary key,
  attempts smallint not null default 0,
  code_sent_at timestamptz not null default now(),
  locked_until timestamptz
);

-- Support inbox (WhatsApp, email, Instagram, contact form) linked to customer and order.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('whatsapp', 'email', 'instagram', 'contact_form', 'phone')),
  user_id uuid references auth.users (id) on delete set null,
  contact text,
  order_id uuid,
  subject text,
  status text not null default 'open' check (status in ('open', 'waiting', 'closed')),
  assigned_to uuid references auth.users (id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  body text not null,
  staff_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.saved_replies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  topic text,
  sort smallint not null default 0
);

-- Loyalty and referrals (designed, off at launch: settings.loyalty.enabled = false).
create table public.loyalty_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  points integer not null,
  reason text not null check (reason in ('join', 'order', 'finder', 'review', 'birthday', 'referral', 'redeem', 'expire', 'adjust')),
  order_id uuid,
  note text,
  created_at timestamptz not null default now()
);
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  referred_email text,
  referred_user_id uuid references auth.users (id) on delete set null,
  status text not null default 'invited' check (status in ('invited', 'joined', 'qualified', 'rewarded')),
  first_order_id uuid,
  created_at timestamptz not null default now()
);
