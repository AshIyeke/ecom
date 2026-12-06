-- Orders taken by staff (WhatsApp, phone, in person, Instagram) and paid by link.

alter table public.orders drop constraint if exists orders_source_check;
alter table public.orders add constraint orders_source_check
  check (source in ('web', 'pos', 'whatsapp', 'admin', 'phone', 'instagram'));

-- A staff draft bag: priced by quote_cart while the order is being put together, never shown to shoppers.
alter table public.carts add column if not exists staff_draft boolean not null default false;

insert into public.message_templates (key, name, audience, channels, subject, marketing, phase) values
  ('payment_link', 'Order: payment link', 'customer', '{email}', 'Pay for your order', false, 1)
on conflict (key) do nothing;
