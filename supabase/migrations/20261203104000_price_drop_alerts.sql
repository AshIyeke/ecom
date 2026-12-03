-- Price drop alerts: when a full bottle's effective price falls, tell people who
-- saved the product (wishlist, notify_price_drop) or set a price_drop alert.
-- One message per person, variant and new price.
create or replace function public.after_variant_price_drop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_price integer := public.variant_price(old);
  new_price integer := public.variant_price(new);
  p public.products;
  w record;
  a public.stock_alerts;
begin
  if new.is_sample or new_price >= old_price then
    return null;
  end if;
  select * into p from public.products where id = new.product_id;
  if p.status <> 'published' then
    return null;
  end if;

  for w in
    select wi.user_id, pr.email
    from public.wishlist_items wi
    join public.profiles pr on pr.id = wi.user_id
    where wi.product_id = new.product_id and wi.notify_price_drop
      and (wi.variant_id is null or wi.variant_id = new.id)
      and pr.email is not null
  loop
    perform public.enqueue_notification('price_drop',
      jsonb_build_object('product_slug', p.slug, 'variant_id', new.id, 'old_price_ngn', old_price),
      w.email, null, w.user_id, null,
      'price_drop:' || w.user_id || ':' || new.id || ':' || new_price, now(), false, false);
  end loop;

  for a in
    select * from public.stock_alerts
    where status = 'pending' and kind = 'price_drop'
      and (variant_id = new.id or (variant_id is null and product_id = new.product_id))
  loop
    perform public.enqueue_notification('price_drop',
      jsonb_build_object('product_slug', p.slug, 'variant_id', new.id, 'old_price_ngn', old_price, 'alert_id', a.id),
      coalesce(a.email, (select email from public.profiles where id = a.user_id)), a.phone, a.user_id, null,
      'price_drop:' || a.id || ':' || new_price, now(), a.channel = 'whatsapp', a.channel = 'sms');
    update public.stock_alerts set status = 'sent', sent_at = now() where id = a.id;
  end loop;
  return null;
end;
$$;
revoke all on function public.after_variant_price_drop() from public, anon, authenticated;

drop trigger if exists variants_price_drop on public.variants;
create trigger variants_price_drop after update of price_ngn, sale_price_ngn, sale_starts_at, sale_ends_at on public.variants
  for each row execute function public.after_variant_price_drop();
