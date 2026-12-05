-- "Ask us for a brand" (Figma Brands A to Z 268:1506) takes WhatsApp or email, so a message needs
-- one way to reply, not necessarily an email.
alter table public.contact_messages alter column email drop not null;
alter table public.contact_messages drop constraint if exists contact_messages_reach_check;
alter table public.contact_messages add constraint contact_messages_reach_check check (email is not null or phone is not null);
