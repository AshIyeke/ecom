-- OUD & ORIGIN · 7/10 · Store settings (every open decision lives here), content
-- (home blocks, banners, FAQ, policy pages, journal), message templates and the
-- notification outbox (email now; WhatsApp/SMS log-only until a provider is chosen).

create table public.settings (
  key text primary key,                       -- 'delivery', 'returns', 'vat' …
  value jsonb not null,
  description text,
  is_public boolean not null default true,    -- readable by the storefront
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

create or replace function public.setting(k text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select value from public.settings where key = k;
$$;

-- Small editable pieces: announcement bar, home sections, promises, footer credits.
create table public.content_blocks (
  key text primary key,                       -- 'announcement', 'home.hero', 'home.promises'
  value jsonb not null,
  status public.publish_status not null default 'published',
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger content_blocks_updated_at before update on public.content_blocks
  for each row execute function public.set_updated_at();

-- Long pages: policies, about, authenticity, delivery, atelier, perfumer.
create table public.pages (
  slug text primary key,                      -- 'privacy', 'terms', 'about'
  title text not null,
  lead text,
  body_md text not null default '',
  sections jsonb not null default '[]'::jsonb,
  status public.publish_status not null default 'published',
  seo_title text,
  seo_description text,
  version smallint not null default 1,
  effective_date date,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  topic text not null,                        -- 'Delivery', 'Authenticity', 'Returns', 'Payments', 'Samples'
  question text not null,
  answer_md text not null,
  sort smallint not null default 0,
  status public.publish_status not null default 'published'
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null,                    -- 'announcement', 'home.hero', 'shelf.own'
  title text,
  body text,
  cta_label text,
  cta_href text,
  image_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  sort smallint not null default 0,
  status public.publish_status not null default 'draft'
);

-- Journal (Phase 2).
create table public.journal_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  lead text,
  body_md text not null default '',
  hero_image_url text,
  author text,
  tags text[] not null default '{}',
  product_ids uuid[] not null default '{}',   -- shoppable products
  status public.publish_status not null default 'draft',
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger journal_posts_updated_at before update on public.journal_posts
  for each row execute function public.set_updated_at();

-- Message templates: on/off per channel, editable subject line.
create table public.message_templates (
  key text primary key,                       -- 'order_confirmed', 'out_for_delivery' …
  name text not null,
  audience text not null default 'customer' check (audience in ('customer', 'staff')),
  channels public.channel[] not null default '{email}',
  email_enabled boolean not null default true,
  whatsapp_enabled boolean not null default false,
  sms_enabled boolean not null default false,
  subject text,
  marketing boolean not null default false,   -- needs marketing consent
  phase smallint not null default 1,
  updated_at timestamptz not null default now()
);

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  template text not null,
  channel public.channel not null,
  to_address text not null,                   -- email or E.164 phone
  user_id uuid references auth.users (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  dedupe_key text unique,                     -- eg 'order_confirmed:OO-10482:email'
  status public.outbox_status not null default 'queued',
  attempts smallint not null default 0,
  last_error text,
  send_after timestamptz not null default now(),
  sent_at timestamptz,
  provider_id text,
  created_at timestamptz not null default now()
);
create index notification_outbox_due_idx on public.notification_outbox (status, send_after);
create index notification_outbox_order_idx on public.notification_outbox (order_id);

-- Queue a message on every channel the template has on and the person allows.
-- Order updates: email always (it carries the record); WhatsApp/SMS only if opted in.
create or replace function public.enqueue_notification(
  p_template text,
  p_payload jsonb,
  p_email text default null,
  p_phone text default null,
  p_user_id uuid default null,
  p_order_id uuid default null,
  p_dedupe text default null,
  p_send_after timestamptz default now(),
  p_whatsapp_ok boolean default false,
  p_sms_ok boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.message_templates;
  base text := coalesce(p_dedupe, p_template || ':' || coalesce(p_order_id::text, p_email, p_phone, gen_random_uuid()::text));
begin
  select * into t from public.message_templates where key = p_template;
  if not found then
    raise exception 'Unknown message template %', p_template;
  end if;

  if t.email_enabled and 'email' = any (t.channels) and p_email is not null then
    insert into public.notification_outbox (template, channel, to_address, user_id, order_id, payload, dedupe_key, send_after)
    values (p_template, 'email', p_email, p_user_id, p_order_id, p_payload, base || ':email', p_send_after)
    on conflict (dedupe_key) do nothing;
  end if;
  if t.whatsapp_enabled and 'whatsapp' = any (t.channels) and p_phone is not null and p_whatsapp_ok then
    insert into public.notification_outbox (template, channel, to_address, user_id, order_id, payload, dedupe_key, send_after)
    values (p_template, 'whatsapp', p_phone, p_user_id, p_order_id, p_payload, base || ':whatsapp', p_send_after)
    on conflict (dedupe_key) do nothing;
  end if;
  if t.sms_enabled and 'sms' = any (t.channels) and p_phone is not null and p_sms_ok then
    insert into public.notification_outbox (template, channel, to_address, user_id, order_id, payload, dedupe_key, send_after)
    values (p_template, 'sms', p_phone, p_user_id, p_order_id, p_payload, base || ':sms', p_send_after)
    on conflict (dedupe_key) do nothing;
  end if;
end;
$$;

-- Staff alerts go to the addresses in settings.staff_alerts.
create or replace function public.notify_staff(p_template text, p_payload jsonb, p_dedupe text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  addr text;
begin
  for addr in
    select jsonb_array_elements_text(coalesce(public.setting('staff_alerts') -> 'emails', '[]'::jsonb))
  loop
    perform public.enqueue_notification(
      p_template, p_payload, addr, null, null, null,
      coalesce(p_dedupe, p_template || ':' || md5(p_payload::text)) || ':' || addr
    );
  end loop;
end;
$$;
