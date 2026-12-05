-- Price a make-your-own layering pair: exactly one body mist and one of our own full-size perfumes.
create or replace function public.price_cart_line(l public.cart_lines)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b public.bundles;
  v public.variants;
  p public.products;
  items jsonb := '[]'::jsonb;
  list_total integer := 0;
  unit integer;
  vid uuid;
  chosen uuid[];
  n integer := 0;
  mists integer := 0;
  perfumes integer := 0;
begin
  if l.variant_id is not null then
    select * into v from public.variants where id = l.variant_id and status = 'published';
    if not found then
      return jsonb_build_object('error', 'unavailable');
    end if;
    select * into p from public.products where id = v.product_id;
    if p.status <> 'published' then
      return jsonb_build_object('error', 'unavailable');
    end if;
    unit := public.variant_price(v);
    return jsonb_build_object(
      'unit_price', unit,
      'list_unit_price', v.price_ngn,
      'name', coalesce(p.display_name, p.name),
      'product_slug', p.slug,
      'sku', v.sku,
      'size_ml', v.size_ml,
      'items', jsonb_build_array(jsonb_build_object('variant_id', v.id, 'qty', 1))
    );
  end if;

  select * into b from public.bundles where id = l.bundle_id and status = 'published';
  if not found then
    return jsonb_build_object('error', 'unavailable');
  end if;

  -- Items: the shopper's choice (pick-your-own, swapped mist) or the bundle's default.
  if coalesce(array_length(l.bundle_variant_ids, 1), 0) > 0 then
    chosen := l.bundle_variant_ids;
  else
    select array_agg(bi.variant_id order by bi.sort) into chosen
    from public.bundle_items bi
    where bi.bundle_id = b.id and bi.role <> 'alternate_mist';
  end if;

  if b.kind = 'discovery_pick' and coalesce(array_length(chosen, 1), 0) <> coalesce(b.vials, 5) then
    return jsonb_build_object('error', 'selection_incomplete', 'needed', coalesce(b.vials, 5));
  end if;

  foreach vid in array coalesce(chosen, '{}') loop
    select * into v from public.variants where id = vid and status = 'published';
    if not found then
      return jsonb_build_object('error', 'unavailable');
    end if;
    if b.kind = 'layering_pick' then
      select * into p from public.products where id = v.product_id and status = 'published';
      if not found then
        return jsonb_build_object('error', 'unavailable');
      end if;
      if p.type = 'body_mist' and not v.is_sample then
        mists := mists + 1;
      elsif p.type = 'perfume' and p.shelf = 'own' and not v.is_sample then
        perfumes := perfumes + 1;
      else
        return jsonb_build_object('error', 'invalid_choice');
      end if;
    end if;
    -- Layering choices must come from the bundle (default or alternate mist).
    if b.kind = 'layering' and not exists (
      select 1 from public.bundle_items bi where bi.bundle_id = b.id and bi.variant_id = vid
    ) then
      return jsonb_build_object('error', 'invalid_choice');
    end if;
    list_total := list_total + public.variant_price(v);
    items := items || jsonb_build_object('variant_id', vid, 'qty', 1);
    n := n + 1;
  end loop;

  if b.kind = 'layering_pick' and (mists <> 1 or perfumes <> 1) then
    return jsonb_build_object('error', 'invalid_choice');
  end if;

  if n = 0 then
    return jsonb_build_object('error', 'unavailable');
  end if;

  if b.fixed_price_ngn is not null then
    unit := b.fixed_price_ngn;
  elsif b.discount_pct is not null then
    unit := round(list_total * (1 - b.discount_pct / 100.0));
  else
    unit := list_total;
  end if;

  return jsonb_build_object(
    'unit_price', unit,
    'list_unit_price', greatest(list_total, unit),
    'name', b.name,
    'bundle_slug', b.slug,
    'sku', 'SET-' || upper(b.slug),
    'size_ml', null,
    'items', items
  );
end;
$$;

revoke execute on function public.price_cart_line(public.cart_lines) from public, anon, authenticated;

insert into public.bundles (slug, kind, name, description, discount_pct, status, sort)
select 'your-own-pair', 'layering_pick', 'Your own layering pair',
       'Any body mist with any of our own perfumes.',
       round(coalesce((select (value -> 'discount')::numeric from public.settings where key = 'layering'), 0.1) * 100),
       'published', 999
where not exists (select 1 from public.bundles where slug = 'your-own-pair');
