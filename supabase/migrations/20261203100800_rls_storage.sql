-- OUD & ORIGIN · 9/10 · Row level security and storage buckets.
-- Rules: published catalogue and content are public; shoppers see only their own
-- rows; staff read operational data by role. Writes to orders, payments, stock and
-- other sensitive tables go through server actions using the service role (which
-- bypasses RLS) after an explicit role check, or through the functions above.

do $$
declare
  t text;
begin
  foreach t in array array[
    'audit_log', 'families', 'brands', 'harvests', 'products', 'product_images', 'variants', 'price_changes',
    'bundles', 'bundle_items', 'layering_pairs', 'collections', 'collection_items',
    'locations', 'stock_levels', 'suppliers', 'supplier_documents', 'purchase_orders', 'po_lines',
    'production_runs', 'batches', 'stock_movements', 'stock_reservations', 'stock_counts', 'stock_count_lines',
    'sourcing_requests', 'consent_log', 'addresses', 'delivery_areas', 'wishlist_items', 'stock_alerts',
    'finder_results', 'newsletter_subscribers', 'contact_messages', 'otp_attempts', 'conversations',
    'conversation_messages', 'saved_replies', 'loyalty_ledger', 'referrals', 'carts', 'cart_lines', 'orders',
    'order_lines', 'order_events', 'payments', 'webhook_events', 'refunds', 'deliveries', 'discount_codes',
    'discount_redemptions', 'offers', 'gift_cards', 'gift_card_ledger', 'returns', 'return_lines',
    'return_photos', 'return_events', 'reviews', 'atelier_bookings', 'event_enquiries', 'settings',
    'content_blocks', 'pages', 'faqs', 'banners', 'journal_posts', 'message_templates', 'notification_outbox',
    'profiles', 'roles', 'user_roles'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Drop the old policies on tables we keep, so the rules below are the only ones.
do $$
declare
  pol record;
begin
  for pol in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'roles', 'user_roles')
  loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Public catalogue and content (read-only for everyone, all access for staff)
-- ---------------------------------------------------------------------------
create policy "public read" on public.families for select using (true);
create policy "public read" on public.harvests for select using (true);
create policy "public read" on public.locations for select using (true);
create policy "public read" on public.delivery_areas for select using (active or public.is_staff());
create policy "public read" on public.brands for select using (status = 'published' or public.is_staff());
create policy "public read" on public.products for select using (status = 'published' or public.is_staff());
create policy "public read" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.status = 'published' or public.is_staff()))
);
create policy "public read" on public.variants for select using (
  (status = 'published' and exists (select 1 from public.products p where p.id = product_id and p.status = 'published'))
  or public.is_staff()
);
create policy "public read" on public.bundles for select using (status = 'published' or public.is_staff());
create policy "public read" on public.bundle_items for select using (true);
create policy "public read" on public.layering_pairs for select using (true);
create policy "public read" on public.collections for select using (status = 'published' or public.is_staff());
create policy "public read" on public.collection_items for select using (true);
create policy "public read" on public.stock_levels for select using (true);
create policy "public read" on public.stock_reservations for select using (public.is_staff());
create policy "public read" on public.settings for select using (is_public or public.is_staff());
create policy "public read" on public.content_blocks for select using (status = 'published' or public.is_staff());
create policy "public read" on public.pages for select using (status = 'published' or public.is_staff());
create policy "public read" on public.faqs for select using (status = 'published' or public.is_staff());
create policy "public read" on public.banners for select using (
  (status = 'published' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
  or public.is_staff()
);
create policy "public read" on public.journal_posts for select using (status = 'published' or public.is_staff());
create policy "public read" on public.reviews for select using (
  status = 'published' or user_id = auth.uid() or public.is_staff()
);

-- Variant cost is staff-only: the API roles get every column except cost_ngn.
revoke select on public.variants from anon, authenticated;
grant select (id, product_id, sku, size_ml, label, price_ngn, sale_price_ngn, sale_starts_at, sale_ends_at,
  list_price, list_currency, is_sample, barcode, reorder_point, status, sort, created_at, updated_at)
  on public.variants to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Shopper-owned rows
-- ---------------------------------------------------------------------------
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- Shoppers may only edit their own details, not points, staff notes or referral data.
revoke update on public.profiles from anon, authenticated;
grant update (name, full_name, first_name, last_name, phone, birthday, avatar_url, marketing_consent, order_updates, scent_profile)
  on public.profiles to authenticated;

create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "staff addresses" on public.addresses for select using (public.is_staff());
create policy "own wishlist" on public.wishlist_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own alerts read" on public.stock_alerts for select using (user_id = auth.uid() or public.is_staff());
create policy "own alerts update" on public.stock_alerts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own finder" on public.finder_results for select using (user_id = auth.uid() or public.is_staff());
create policy "own consent" on public.consent_log for select using (user_id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own carts" on public.carts for select using (user_id = auth.uid());
create policy "own cart lines" on public.cart_lines for select using (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);
create policy "own orders" on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy "own order lines" on public.order_lines for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "own order events" on public.order_events for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "own deliveries" on public.deliveries for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "own refunds" on public.refunds for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "own returns" on public.returns for select using (user_id = auth.uid() or public.is_staff());
create policy "own return lines" on public.return_lines for select using (
  exists (select 1 from public.returns r where r.id = return_id and (r.user_id = auth.uid() or public.is_staff()))
);
create policy "own return photos" on public.return_photos for select using (
  exists (select 1 from public.returns r where r.id = return_id and (r.user_id = auth.uid() or public.is_staff()))
);
create policy "own return events" on public.return_events for select using (
  exists (select 1 from public.returns r where r.id = return_id and (r.user_id = auth.uid() or public.is_staff()))
);
create policy "own codes" on public.discount_codes for select using (user_id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own gift cards" on public.gift_cards for select using (purchaser_id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own loyalty" on public.loyalty_ledger for select using (user_id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own referrals" on public.referrals for select using (referrer_id = auth.uid() or public.is_staff(array['owner', 'manager']));
create policy "own bookings" on public.atelier_bookings for select using (user_id = auth.uid() or public.is_staff());
create policy "own roles" on public.user_roles for select using (user_id = auth.uid() or public.is_staff(array['owner']));
create policy "roles read" on public.roles for select using (true);

-- ---------------------------------------------------------------------------
-- Staff-only reads (writes go through service-role server actions)
-- ---------------------------------------------------------------------------
create policy "staff read" on public.payments for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.stock_movements for select using (public.is_staff());
create policy "staff read" on public.batches for select using (public.is_staff());
create policy "staff read" on public.stock_counts for select using (public.is_staff());
create policy "staff read" on public.stock_count_lines for select using (public.is_staff());
create policy "staff read" on public.price_changes for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.suppliers for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.supplier_documents for select using (public.is_staff(array['owner']));
create policy "staff read" on public.purchase_orders for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.po_lines for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.production_runs for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.sourcing_requests for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.newsletter_subscribers for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.contact_messages for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.conversations for select using (public.is_staff());
create policy "staff read" on public.conversation_messages for select using (public.is_staff());
create policy "staff read" on public.saved_replies for select using (public.is_staff());
create policy "staff read" on public.discount_redemptions for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.offers for select using (true);
create policy "staff read" on public.gift_card_ledger for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.event_enquiries for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.message_templates for select using (public.is_staff());
create policy "staff read" on public.notification_outbox for select using (public.is_staff(array['owner', 'manager']));
create policy "staff read" on public.audit_log for select using (public.is_staff(array['owner']));
-- webhook_events and otp_attempts: service role only (no policies).

-- The availability view reads reservations with the owner's rights (counts only).
grant select on public.variant_availability to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true),
       ('return-photos', 'return-photos', false),
       ('ops-private', 'ops-private', false)
on conflict (id) do update set public = excluded.public;

-- Drop old storage policies on product-images (uploads now go through server actions).
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (qual ilike '%product-images%' or with_check ilike '%product-images%')
  loop
    execute format('drop policy %I on storage.objects', pol.policyname);
  end loop;
end;
$$;

create policy "product images public read" on storage.objects for select
  using (bucket_id = 'product-images');
create policy "return photos owner read" on storage.objects for select
  using (bucket_id = 'return-photos' and (owner = auth.uid() or public.is_staff()));
create policy "ops files staff read" on storage.objects for select
  using (bucket_id = 'ops-private' and public.is_staff(array['owner', 'manager']));
