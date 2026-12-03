-- M5 · Sign-in support: move a guest bag into the shopper's bag when they sign in.
-- Service role only. Atomic: lines are merged (quantities added, capped at 20),
-- the shopper's own gift, samples and code win, and the guest cart is removed.

create or replace function public.merge_guest_cart(p_guest_token text, p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.carts;
  u uuid;
begin
  select * into g from public.carts
  where guest_token = p_guest_token and converted_order_id is null
  for update;

  select id into u from public.carts
  where user_id = p_user_id and converted_order_id is null
  for update;

  if g.id is null or g.id = u then
    return u;
  end if;

  -- A guest cart already claimed by someone else is left alone.
  if g.user_id is not null and g.user_id <> p_user_id then
    return u;
  end if;

  if u is null then
    update public.carts set user_id = p_user_id, guest_token = null where id = g.id;
    return g.id;
  end if;

  insert into public.cart_lines (cart_id, variant_id, qty, engraving)
  select u, variant_id, qty, engraving
  from public.cart_lines where cart_id = g.id and variant_id is not null
  on conflict (cart_id, variant_id) where variant_id is not null
  do update set qty = least(20, public.cart_lines.qty + excluded.qty);

  insert into public.cart_lines (cart_id, bundle_id, bundle_variant_ids, qty)
  select u, bundle_id, bundle_variant_ids, qty
  from public.cart_lines where cart_id = g.id and bundle_id is not null;

  update public.carts c set
    free_samples = case when cardinality(c.free_samples) = 0 then g.free_samples else c.free_samples end,
    gift = case when c.gift = '{}'::jsonb then g.gift else c.gift end,
    discount_code = coalesce(c.discount_code, g.discount_code),
    email = coalesce(c.email, g.email),
    phone = coalesce(c.phone, g.phone)
  where c.id = u;

  delete from public.carts where id = g.id;
  return u;
end;
$$;

revoke execute on function public.merge_guest_cart(text, uuid) from public, anon, authenticated;
