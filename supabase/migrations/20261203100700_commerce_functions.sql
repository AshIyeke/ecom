-- OUD & ORIGIN · 8/10 · Commerce logic in the database (one transaction each):
-- pricing a bag, placing an order, the order state machine, payment confirmation,
-- expiry of unpaid orders, returns, stock alerts, search, new-user setup.
-- Mutating functions are callable only by the service role: server actions check
-- who the caller is (cart owner, staff role) before calling them.

-- ---------------------------------------------------------------------------
-- Pricing
-- ---------------------------------------------------------------------------

-- Price one bag line. Returns {unit_price, list_unit_price, name, items:[{variant_id, qty}], error}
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

-- Delivery fee for a method, after any free-delivery threshold.
create or replace function public.delivery_fee(p_method text, p_goods_ngn integer)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d jsonb := public.setting('delivery');
  m jsonb;
  threshold integer;
begin
  select x into m from jsonb_array_elements(d -> 'methods') x where x ->> 'id' = p_method;
  if m is null then
    raise exception 'Unknown delivery method %', p_method using errcode = 'P0001';
  end if;
  threshold := nullif(d ->> 'free_delivery_threshold', '')::integer;
  if threshold is not null and p_goods_ngn >= threshold and p_method <> 'worldwide' then
    return 0;
  end if;
  return coalesce((m ->> 'fee_ngn')::integer, (m ->> 'fee_from_ngn')::integer, 0);
end;
$$;

-- Validate a code against a bag. Returns {ok, code_id, type, amount, free_delivery, message}.
create or replace function public.check_discount(
  p_code text, p_goods_ngn integer, p_email text, p_user_id uuid, p_has_full_bottle boolean
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.discount_codes;
  used integer;
  amount integer := 0;
begin
  if p_code is null or btrim(p_code) = '' then
    return jsonb_build_object('ok', false);
  end if;
  select * into c from public.discount_codes where code = upper(btrim(p_code)) and active;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'That code is not valid.');
  end if;
  if c.starts_at is not null and c.starts_at > now() then
    return jsonb_build_object('ok', false, 'message', 'That code is not active yet.');
  end if;
  if c.ends_at is not null and c.ends_at < now() then
    return jsonb_build_object('ok', false, 'message', 'That code has expired.');
  end if;
  if c.max_uses is not null and c.uses >= c.max_uses then
    return jsonb_build_object('ok', false, 'message', 'That code has been used up.');
  end if;
  if c.min_order_ngn is not null and p_goods_ngn < c.min_order_ngn then
    return jsonb_build_object('ok', false, 'message',
      'Spend ₦' || to_char(c.min_order_ngn, 'FM999,999,999') || ' or more to use this code.');
  end if;
  if (c.user_id is not null and c.user_id is distinct from p_user_id)
     and (c.email is null or lower(c.email) is distinct from lower(p_email)) then
    return jsonb_build_object('ok', false, 'message', 'That code belongs to another account.');
  end if;
  if c.max_uses_per_customer is not null and p_email is not null then
    select count(*) into used from public.discount_redemptions r
    where r.code_id = c.id and lower(r.email) = lower(p_email);
    if used >= c.max_uses_per_customer then
      return jsonb_build_object('ok', false, 'message', 'You have already used this code.');
    end if;
  end if;
  if (c.first_order_only or c.type = 'first_order') and p_email is not null and exists (
    select 1 from public.orders o where lower(o.email) = lower(p_email) and o.paid_at is not null
  ) then
    return jsonb_build_object('ok', false, 'message', 'This code is for a first order only.');
  end if;
  if c.type = 'discovery_credit' and not p_has_full_bottle then
    return jsonb_build_object('ok', false, 'message', 'Discovery credit comes off a full bottle. Add one to your bag.');
  end if;

  if c.type = 'percent' then
    amount := round(p_goods_ngn * c.value / 100.0);
  elsif c.type = 'free_delivery' then
    amount := 0;
  else
    amount := c.value::integer;
  end if;
  if c.max_discount_ngn is not null then
    amount := least(amount, c.max_discount_ngn);
  end if;
  amount := least(amount, p_goods_ngn);

  return jsonb_build_object(
    'ok', true, 'code_id', c.id, 'code', c.code, 'type', c.type,
    'amount', amount, 'free_delivery', c.type = 'free_delivery'
  );
end;
$$;

-- Price a whole bag. Everything the bag drawer, bag page and checkout show comes from here.
create or replace function public.quote_cart(p_cart_id uuid, p_delivery_method text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.carts;
  l public.cart_lines;
  priced jsonb;
  lines jsonb := '[]'::jsonb;
  problems jsonb := '[]'::jsonb;
  need jsonb := '{}'::jsonb;       -- variant_id -> qty
  item jsonb;
  goods integer := 0;
  extras integer := 0;
  wrap integer := 0;
  fee integer := 0;
  disc jsonb := jsonb_build_object('ok', false);
  discount integer := 0;
  has_full_bottle boolean := false;
  total integer;
  vat_rate numeric := coalesce((public.setting('vat') ->> 'rate')::numeric, 0.075);
  engraving_fee integer := coalesce((public.setting('atelier') -> 'engraving' ->> 'fee_ngn')::integer, 0);
  k text;
  avail integer;
begin
  select * into c from public.carts where id = p_cart_id;
  if not found then
    raise exception 'Cart not found' using errcode = 'P0002';
  end if;

  for l in select * from public.cart_lines where cart_id = c.id order by created_at loop
    priced := public.price_cart_line(l);
    if priced ? 'error' then
      problems := problems || jsonb_build_object('line_id', l.id, 'error', priced ->> 'error', 'needed', priced -> 'needed');
      continue;
    end if;
    for item in select * from jsonb_array_elements(priced -> 'items') loop
      need := jsonb_set(need, array[item ->> 'variant_id'],
        to_jsonb(coalesce((need ->> (item ->> 'variant_id'))::integer, 0) + l.qty));
      if exists (
        select 1 from public.variants v join public.products p on p.id = v.product_id
        where v.id = (item ->> 'variant_id')::uuid and not v.is_sample and p.type = 'perfume'
      ) then
        has_full_bottle := true;
      end if;
    end loop;
    goods := goods + (priced ->> 'unit_price')::integer * l.qty;
    if l.engraving is not null and btrim(l.engraving) <> '' then
      extras := extras + engraving_fee * l.qty;
    end if;
    lines := lines || (priced || jsonb_build_object(
      'line_id', l.id, 'variant_id', l.variant_id, 'bundle_id', l.bundle_id, 'qty', l.qty,
      'line_total', (priced ->> 'unit_price')::integer * l.qty, 'engraving', l.engraving));
  end loop;

  -- Stock check against live availability.
  for k in select jsonb_object_keys(need) loop
    select a.available into avail from public.variant_availability a where a.variant_id = k::uuid;
    if coalesce(avail, 0) < (need ->> k)::integer then
      problems := problems || jsonb_build_object('variant_id', k, 'error', 'stock', 'available', coalesce(avail, 0));
    end if;
  end loop;

  if c.discount_code is not null then
    disc := public.check_discount(c.discount_code, goods, c.email, c.user_id, has_full_bottle);
    if (disc ->> 'ok')::boolean then
      discount := (disc ->> 'amount')::integer;
    end if;
  end if;

  if coalesce((c.gift ->> 'wrap')::boolean, false) then
    wrap := coalesce((public.setting('gifting') ->> 'gift_wrap_ngn')::integer, 0);
  end if;

  if p_delivery_method is not null then
    fee := public.delivery_fee(p_delivery_method, goods - discount);
    if coalesce((disc ->> 'free_delivery')::boolean, false) then
      fee := 0;
    end if;
  end if;

  total := greatest(goods - discount, 0) + fee + wrap + extras;

  return jsonb_build_object(
    'cart_id', c.id,
    'lines', lines,
    'problems', problems,
    'subtotal_ngn', goods,
    'discount_ngn', discount,
    'discount', disc,
    'delivery_method', p_delivery_method,
    'delivery_fee_ngn', fee,
    'gift_wrap_ngn', wrap,
    'extras_ngn', extras,
    'total_ngn', total,
    'vat_included_ngn', round(total * vat_rate / (1 + vat_rate)),
    'has_full_bottle', has_full_bottle,
    'item_count', (select coalesce(sum(qty), 0) from public.cart_lines where cart_id = c.id)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Placing an order
-- ---------------------------------------------------------------------------
-- p_contact:  {email, phone, first_name, last_name, whatsapp_updates, sms_updates, marketing}
-- p_address:  {street, area, lga, state, country, landmark, zone, recipient_name, phone} (null for pickup)
-- p_delivery: {method, date, window}
create or replace function public.place_order(
  p_cart_id uuid,
  p_contact jsonb,
  p_address jsonb,
  p_delivery jsonb,
  p_payment_method public.payment_method
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.carts;
  q jsonb;
  line jsonb;
  item jsonb;
  o public.orders;
  parent_id uuid;
  hold_minutes integer := coalesce((public.setting('payments') ->> 'bank_transfer_hold_minutes')::integer, 30);
  samples_allowed integer := coalesce((public.setting('samples') ->> 'free_per_order')::integer, 0);
  sample_slugs text[] := '{}';
  s uuid;
  sv public.variants;
  sp public.products;
  avail integer;
  k text;
  need jsonb := '{}'::jsonb;
begin
  select * into c from public.carts where id = p_cart_id for update;
  if not found or c.converted_order_id is not null then
    raise exception 'Cart not found' using errcode = 'P0002';
  end if;
  if coalesce(p_contact ->> 'email', '') = '' then
    raise exception 'Email is required' using errcode = 'P0001';
  end if;
  if (p_delivery ->> 'method') <> 'pickup' and p_address is null then
    raise exception 'Address is required' using errcode = 'P0001';
  end if;

  -- Lock the variants being bought so two orders cannot take the last unit.
  perform 1 from public.variants v
  where v.id in (
    select (x ->> 'variant_id')::uuid
    from public.cart_lines cl, jsonb_array_elements(public.price_cart_line(cl) -> 'items') x
    where cl.cart_id = c.id
  )
  for update;

  q := public.quote_cart(c.id, p_delivery ->> 'method');
  if jsonb_array_length(q -> 'lines') = 0 then
    raise exception 'Your bag is empty' using errcode = 'P0001';
  end if;
  if jsonb_array_length(q -> 'problems') > 0 then
    raise exception 'BAG_CHANGED:%', (q -> 'problems')::text using errcode = 'P0001';
  end if;
  if c.discount_code is not null and not coalesce((q -> 'discount' ->> 'ok')::boolean, false) then
    raise exception 'CODE_INVALID:%', coalesce(q -> 'discount' ->> 'message', 'That code is not valid.') using errcode = 'P0001';
  end if;

  insert into public.orders (
    user_id, cart_id, email, phone, first_name, last_name, status,
    subtotal_ngn, discount_ngn, delivery_fee_ngn, gift_wrap_ngn, extras_ngn, total_ngn, vat_included_ngn,
    discount_code, delivery_method, delivery_zone, delivery_date, delivery_window, address, gift,
    payment_method, whatsapp_updates, sms_updates, expires_at
  ) values (
    c.user_id, c.id, lower(p_contact ->> 'email'), p_contact ->> 'phone', p_contact ->> 'first_name', p_contact ->> 'last_name',
    'awaiting_payment',
    (q ->> 'subtotal_ngn')::integer, (q ->> 'discount_ngn')::integer, (q ->> 'delivery_fee_ngn')::integer,
    (q ->> 'gift_wrap_ngn')::integer, (q ->> 'extras_ngn')::integer, (q ->> 'total_ngn')::integer,
    (q ->> 'vat_included_ngn')::integer,
    case when coalesce((q -> 'discount' ->> 'ok')::boolean, false) then q -> 'discount' ->> 'code' end,
    p_delivery ->> 'method', coalesce(p_address ->> 'zone', p_delivery ->> 'method'),
    nullif(p_delivery ->> 'date', '')::date, p_delivery ->> 'window', p_address, c.gift,
    p_payment_method,
    coalesce((p_contact ->> 'whatsapp_updates')::boolean, false),
    coalesce((p_contact ->> 'sms_updates')::boolean, false),
    now() + make_interval(mins => hold_minutes)
  )
  returning * into o;

  for line in select * from jsonb_array_elements(q -> 'lines') loop
    insert into public.order_lines (
      order_id, variant_id, bundle_id, product_slug, sku, name, size_ml,
      unit_price_ngn, list_unit_price_ngn, qty, line_total_ngn, engraving
    ) values (
      o.id, (line ->> 'variant_id')::uuid, (line ->> 'bundle_id')::uuid,
      coalesce(line ->> 'product_slug', line ->> 'bundle_slug'), line ->> 'sku', line ->> 'name',
      nullif(line ->> 'size_ml', '')::numeric,
      (line ->> 'unit_price')::integer, (line ->> 'list_unit_price')::integer,
      (line ->> 'qty')::integer, (line ->> 'line_total')::integer, line ->> 'engraving'
    ) returning id into parent_id;

    for item in select * from jsonb_array_elements(line -> 'items') loop
      if line ->> 'bundle_id' is not null then
        insert into public.order_lines (order_id, variant_id, parent_line_id, product_slug, sku, name, size_ml, unit_price_ngn, list_unit_price_ngn, qty, line_total_ngn)
        select o.id, v.id, parent_id, p.slug, v.sku, coalesce(p.display_name, p.name), v.size_ml, 0,
               public.variant_price(v), (line ->> 'qty')::integer, 0
        from public.variants v join public.products p on p.id = v.product_id
        where v.id = (item ->> 'variant_id')::uuid;
      end if;
      need := jsonb_set(need, array[item ->> 'variant_id'],
        to_jsonb(coalesce((need ->> (item ->> 'variant_id'))::integer, 0) + (line ->> 'qty')::integer));
    end loop;
  end loop;

  -- Free 2 ml samples of our own perfumes (skipped quietly if sold out).
  foreach s in array coalesce(c.free_samples[1:samples_allowed], '{}') loop
    select v.* into sv from public.variants v
    where v.product_id = s and v.is_sample and v.status = 'published' limit 1;
    if found then
      select a.available into avail from public.variant_availability a where a.variant_id = sv.id;
      if coalesce(avail, 0) - coalesce((need ->> sv.id::text)::integer, 0) > 0 then
        select * into sp from public.products where id = s;
        insert into public.order_lines (order_id, variant_id, product_slug, sku, name, size_ml, unit_price_ngn, list_unit_price_ngn, qty, line_total_ngn, is_free_sample)
        values (o.id, sv.id, sp.slug, sv.sku, coalesce(sp.display_name, sp.name) || ' (free sample)', sv.size_ml, 0, 0, 1, 0, true);
        need := jsonb_set(need, array[sv.id::text], to_jsonb(coalesce((need ->> sv.id::text)::integer, 0) + 1));
        sample_slugs := sample_slugs || sp.slug;
      end if;
    end if;
  end loop;
  update public.orders set free_samples = sample_slugs where id = o.id;

  -- Hold the stock until payment or expiry.
  for k in select jsonb_object_keys(need) loop
    insert into public.stock_reservations (order_id, variant_id, qty, expires_at)
    values (o.id, k::uuid, (need ->> k)::integer, o.expires_at);
  end loop;

  -- Remember the contact on the bag (abandoned-bag and guest linking).
  update public.carts set email = lower(p_contact ->> 'email'), phone = p_contact ->> 'phone' where id = c.id;

  insert into public.order_events (order_id, to_status, kind, note, actor_id, actor_kind)
  values (o.id, 'awaiting_payment', 'status', 'Order placed', c.user_id, 'customer');

  return jsonb_build_object('order_id', o.id, 'number', o.number, 'total_ngn', o.total_ngn,
    'email', o.email, 'expires_at', o.expires_at);
end;
$$;

-- ---------------------------------------------------------------------------
-- Order state machine
-- ---------------------------------------------------------------------------
create or replace function public.order_transition_allowed(p_from public.order_status, p_to public.order_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_from, p_to) in (
    ('awaiting_payment'::public.order_status, 'paid'::public.order_status),
    ('awaiting_payment', 'cancelled'),
    ('paid', 'packed'),
    ('paid', 'cancelled'),                 -- cancel only before packing
    ('packed', 'with_rider'),
    ('packed', 'ready_to_collect'),
    ('with_rider', 'delivered'),
    ('with_rider', 'packed'),              -- failed delivery goes back to packed
    ('ready_to_collect', 'delivered'),
    ('delivered', 'return_requested'),
    ('return_requested', 'delivered'),     -- return declined
    ('return_requested', 'returned'),
    ('returned', 'refunded'),
    ('cancelled', 'refunded')
  );
$$;

create or replace function public.transition_order(
  p_order_id uuid,
  p_to public.order_status,
  p_actor uuid default null,
  p_note text default null,
  p_actor_kind text default 'staff'
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  from_status public.order_status;
  r public.stock_reservations;
  ol public.order_lines;
  b public.bundles;
  code text;
  payload jsonb;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  from_status := o.status;
  if from_status = p_to then
    return o;
  end if;
  if not public.order_transition_allowed(from_status, p_to) then
    raise exception 'Cannot move order % from % to %', o.number, from_status, p_to using errcode = 'P0001';
  end if;

  update public.orders set
    status = p_to,
    paid_at = case when p_to = 'paid' then now() else paid_at end,
    packed_at = case when p_to = 'packed' then now() else packed_at end,
    dispatched_at = case when p_to = 'with_rider' then now() else dispatched_at end,
    delivered_at = case when p_to = 'delivered' and from_status <> 'return_requested' then now() else delivered_at end,
    cancelled_at = case when p_to = 'cancelled' then now() else cancelled_at end,
    cancel_reason = case when p_to = 'cancelled' then coalesce(p_note, cancel_reason) else cancel_reason end,
    expires_at = case when p_to <> 'awaiting_payment' then null else expires_at end
  where id = o.id
  returning * into o;

  insert into public.order_events (order_id, from_status, to_status, kind, note, actor_id, actor_kind)
  values (o.id, from_status, p_to, 'status', p_note, p_actor, p_actor_kind);

  payload := jsonb_build_object('order_id', o.id, 'number', o.number);

  -- Stock effects.
  if p_to = 'cancelled' and from_status = 'awaiting_payment' then
    delete from public.stock_reservations where order_id = o.id;
  elsif p_to = 'cancelled' and from_status = 'paid' then
    -- Paid but not packed: units go back on the shelf they came from.
    insert into public.stock_movements (variant_id, location_id, qty, reason, order_id, staff_id, note)
    select m.variant_id, m.location_id, -m.qty, 'returned', o.id, p_actor, 'Order cancelled before packing'
    from public.stock_movements m where m.order_id = o.id and m.reason = 'sold';
  elsif p_to = 'with_rider' and from_status = 'packed' then
    update public.deliveries set dispatched_at = now(), attempts = attempts + 1 where order_id = o.id;
  elsif p_to = 'packed' and from_status = 'with_rider' then
    update public.deliveries set failed_reason = coalesce(p_note, 'Delivery failed') where order_id = o.id;
  end if;

  -- Messages.
  if p_to = 'packed' and from_status = 'paid' and o.delivery_method <> 'pickup' then
    perform public.enqueue_notification('order_packed', payload, o.email, o.phone, o.user_id, o.id,
      'order_packed:' || o.number, now(), o.whatsapp_updates, o.sms_updates);
  elsif p_to = 'ready_to_collect' then
    perform public.enqueue_notification('ready_to_collect', payload, o.email, o.phone, o.user_id, o.id,
      'ready_to_collect:' || o.number, now(), o.whatsapp_updates, o.sms_updates);
  elsif p_to = 'with_rider' then
    perform public.enqueue_notification('out_for_delivery', payload, o.email, o.phone, o.user_id, o.id,
      'out_for_delivery:' || o.number || ':' || (select count(*) from public.order_events e where e.order_id = o.id and e.to_status = 'with_rider'),
      now(), o.whatsapp_updates, o.sms_updates);
  elsif p_to = 'delivered' and from_status <> 'return_requested' then
    perform public.enqueue_notification('order_delivered', payload, o.email, o.phone, o.user_id, o.id,
      'order_delivered:' || o.number, now(), o.whatsapp_updates, o.sms_updates);
    perform public.enqueue_notification('review_request', payload, o.email, null, o.user_id, o.id,
      'review_request:' || o.number, now() + interval '10 days');
    -- Discovery sets: issue the credit code and schedule the follow-up.
    for ol in
      select l.* from public.order_lines l join public.bundles bb on bb.id = l.bundle_id
      where l.order_id = o.id and bb.kind in ('discovery_fixed', 'discovery_pick')
    loop
      select * into b from public.bundles where id = ol.bundle_id;
      code := 'DISC-' || upper(substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 3)) || '-' || coalesce(b.credit_ngn, ol.unit_price_ngn);
      insert into public.discount_codes (code, type, value, ends_at, max_uses, max_uses_per_customer, user_id, email, origin_order_id, note)
      values (code, 'discovery_credit', coalesce(b.credit_ngn, ol.unit_price_ngn),
        now() + make_interval(days => coalesce(b.credit_days, (public.setting('discovery_credit') ->> 'window_days')::integer, 60)),
        1, 1, o.user_id, o.email, o.id, 'Discovery set credit');
      perform public.enqueue_notification('discovery_follow_up',
        payload || jsonb_build_object('code', code), o.email, null, o.user_id, o.id,
        'discovery_follow_up:' || o.number || ':' || ol.id, now() + interval '7 days');
    end loop;
  elsif p_to = 'cancelled' then
    perform public.enqueue_notification('order_cancelled', payload || jsonb_build_object('was_paid', from_status = 'paid'),
      o.email, o.phone, o.user_id, o.id, 'order_cancelled:' || o.number, now(), o.whatsapp_updates, o.sms_updates);
  elsif p_to = 'refunded' then
    perform public.enqueue_notification('refund_sent', payload, o.email, o.phone, o.user_id, o.id,
      'refund_sent:' || o.number, now(), o.whatsapp_updates, false);
  end if;

  return o;
end;
$$;

-- ---------------------------------------------------------------------------
-- Payment confirmation (called by the gateway webhook handler only)
-- Returns 'paid' | 'duplicate' | 'mismatch' | 'late' | 'not_found'
-- ---------------------------------------------------------------------------
create or replace function public.mark_order_paid(
  p_reference text,
  p_amount_ngn integer,
  p_currency text,
  p_channel text,
  p_raw jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments;
  o public.orders;
  r record;
  remaining integer;
  loc record;
  take integer;
  dc public.discount_codes;
begin
  select * into pay from public.payments where reference = p_reference for update;
  if not found then
    return 'not_found';
  end if;
  if pay.status = 'success' then
    return 'duplicate';
  end if;
  select * into o from public.orders where id = pay.order_id for update;
  if not found then
    return 'not_found';
  end if;

  if upper(coalesce(p_currency, 'NGN')) <> 'NGN' or p_amount_ngn <> o.total_ngn then
    update public.payments set status = 'failed', raw = p_raw, channel = coalesce(p_channel, channel) where id = pay.id;
    insert into public.order_events (order_id, kind, note, actor_kind)
    values (o.id, 'payment', format('Payment mismatch: received %s %s, expected %s NGN', p_amount_ngn, p_currency, o.total_ngn), 'gateway');
    perform public.notify_staff('staff_payment_mismatch',
      jsonb_build_object('order_id', o.id, 'number', o.number, 'received_ngn', p_amount_ngn, 'currency', p_currency, 'expected_ngn', o.total_ngn, 'reference', p_reference),
      'staff_payment_mismatch:' || p_reference);
    return 'mismatch';
  end if;

  update public.payments set status = 'success', amount_ngn = p_amount_ngn, channel = coalesce(p_channel, channel),
    raw = p_raw, verified_at = now() where id = pay.id;

  if o.status <> 'awaiting_payment' then
    -- Paid after the order was cancelled (eg transfer arrived late): staff decide.
    insert into public.order_events (order_id, kind, note, actor_kind)
    values (o.id, 'payment', 'Payment received after the order was ' || o.status || ' (ref ' || p_reference || ')', 'gateway');
    perform public.notify_staff('staff_payment_mismatch',
      jsonb_build_object('order_id', o.id, 'number', o.number, 'received_ngn', p_amount_ngn, 'expected_ngn', o.total_ngn,
        'reference', p_reference, 'late', true),
      'staff_late_payment:' || p_reference);
    return 'late';
  end if;

  update public.orders set payment_reference = p_reference,
    payment_method = coalesce(case p_channel
      when 'card' then 'card'::public.payment_method
      when 'bank_transfer' then 'bank_transfer'::public.payment_method
      when 'ussd' then 'ussd'::public.payment_method
      else null end, payment_method)
  where id = o.id;

  perform public.transition_order(o.id, 'paid', null, 'Payment confirmed by gateway', 'gateway');

  -- Reservations become sales: take units from the warehouse first, then other locations.
  for r in select variant_id, sum(qty)::int as qty from public.stock_reservations where order_id = o.id group by variant_id loop
    remaining := r.qty;
    for loc in
      select sl.location_id, sl.on_hand from public.stock_levels sl
      where sl.variant_id = r.variant_id and sl.on_hand > 0
      order by (sl.location_id = 'warehouse') desc, sl.on_hand desc
    loop
      exit when remaining <= 0;
      take := least(remaining, loc.on_hand);
      insert into public.stock_movements (variant_id, location_id, qty, reason, order_id, note)
      values (r.variant_id, loc.location_id, -take, 'sold', o.id, o.number);
      remaining := remaining - take;
    end loop;
    if remaining > 0 then
      insert into public.order_events (order_id, kind, note, actor_kind)
      values (o.id, 'note', format('Oversold: %s unit(s) short for variant %s', remaining, r.variant_id), 'system');
    end if;
  end loop;
  delete from public.stock_reservations where order_id = o.id;

  -- Code use.
  if o.discount_code is not null then
    select * into dc from public.discount_codes where code = o.discount_code;
    if found then
      insert into public.discount_redemptions (code_id, order_id, user_id, email, amount_ngn)
      values (dc.id, o.id, o.user_id, o.email, o.discount_ngn) on conflict do nothing;
      update public.discount_codes set uses = uses + 1 where id = dc.id;
    end if;
  end if;

  -- The bag is done.
  update public.carts set converted_order_id = o.id where id = o.cart_id;
  delete from public.cart_lines where cart_id = o.cart_id;

  perform public.enqueue_notification('order_confirmed', jsonb_build_object('order_id', o.id, 'number', o.number),
    o.email, o.phone, o.user_id, o.id, 'order_confirmed:' || o.number, now(), o.whatsapp_updates, o.sms_updates);
  perform public.notify_staff('staff_new_order',
    jsonb_build_object('order_id', o.id, 'number', o.number, 'total_ngn', o.total_ngn, 'delivery_method', o.delivery_method),
    'staff_new_order:' || o.number);

  return 'paid';
end;
$$;

-- Unpaid orders past their hold are cancelled and their stock released.
create or replace function public.expire_unpaid_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
  n integer := 0;
begin
  for o in
    select id from public.orders
    where status = 'awaiting_payment' and expires_at is not null and expires_at < now()
    for update skip locked
  loop
    perform public.transition_order(o.id, 'cancelled', null, 'Not paid in time', 'system');
    update public.payments set status = 'abandoned' where order_id = o.id and status = 'pending';
    n := n + 1;
  end loop;
  delete from public.stock_reservations where expires_at < now() - interval '1 hour';
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- Returns
-- ---------------------------------------------------------------------------
create or replace function public.return_transition_allowed(p_from public.return_status, p_to public.return_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_from, p_to) in (
    ('requested'::public.return_status, 'approved'::public.return_status),
    ('requested', 'declined'),
    ('approved', 'received'),
    ('received', 'refunded'),
    ('received', 'written_off')
  );
$$;

create or replace function public.transition_return(
  p_return_id uuid,
  p_to public.return_status,
  p_actor uuid,
  p_note text default null
)
returns public.returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  rt public.returns;
  o public.orders;
  from_status public.return_status;
  drop_days integer := coalesce((public.setting('returns') ->> 'drop_off_days')::integer, 7);
  payload jsonb;
begin
  select * into rt from public.returns where id = p_return_id for update;
  if not found then
    raise exception 'Return not found' using errcode = 'P0002';
  end if;
  from_status := rt.status;
  if not public.return_transition_allowed(from_status, p_to) then
    raise exception 'Cannot move return % from % to %', rt.number, from_status, p_to using errcode = 'P0001';
  end if;
  select * into o from public.orders where id = rt.order_id;

  update public.returns set
    status = p_to,
    decision_note = coalesce(p_note, decision_note),
    approved_at = case when p_to = 'approved' then now() else approved_at end,
    drop_off_by = case when p_to = 'approved' and method = 'atelier' then (now() + make_interval(days => drop_days))::date else drop_off_by end,
    declined_at = case when p_to = 'declined' then now() else declined_at end,
    received_at = case when p_to = 'received' then now() else received_at end,
    refunded_at = case when p_to = 'refunded' then now() else refunded_at end,
    handled_by = p_actor
  where id = rt.id
  returning * into rt;

  insert into public.return_events (return_id, from_status, to_status, note, actor_id)
  values (rt.id, from_status, p_to, p_note, p_actor);

  payload := jsonb_build_object('return_id', rt.id, 'number', rt.number, 'order_number', o.number);

  if p_to = 'declined' and o.status = 'return_requested' then
    perform public.transition_order(o.id, 'delivered', p_actor, 'Return ' || rt.number || ' declined');
  elsif p_to = 'approved' then
    perform public.enqueue_notification('return_approved', payload, coalesce(rt.email, o.email), null, rt.user_id, o.id, 'return_approved:' || rt.number);
  elsif p_to = 'received' then
    if o.status = 'return_requested' then
      perform public.transition_order(o.id, 'returned', p_actor, 'Return ' || rt.number || ' received');
    end if;
    perform public.enqueue_notification('return_received', payload, coalesce(rt.email, o.email), null, rt.user_id, o.id, 'return_received:' || rt.number);
  elsif p_to = 'refunded' then
    if (select status from public.orders where id = o.id) = 'returned' then
      perform public.transition_order(o.id, 'refunded', p_actor, 'Return ' || rt.number || ' refunded');
    end if;
    perform public.enqueue_notification('return_refunded', payload, coalesce(rt.email, o.email), null, rt.user_id, o.id, 'return_refunded:' || rt.number);
  end if;

  return rt;
end;
$$;

-- ---------------------------------------------------------------------------
-- Stock alerts: low stock to staff, back in stock to shoppers
-- ---------------------------------------------------------------------------
create or replace function public.after_stock_movement_alerts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  now_available integer;
  before_available integer;
  v public.variants;
  p public.products;
  a public.stock_alerts;
begin
  select available into now_available from public.variant_availability where variant_id = new.variant_id;
  before_available := coalesce(now_available, 0) - new.qty;
  select * into v from public.variants where id = new.variant_id;

  if new.qty < 0 and before_available >= v.reorder_point and now_available < v.reorder_point then
    perform public.notify_staff('staff_low_stock',
      jsonb_build_object('variant_id', v.id, 'sku', v.sku, 'available', now_available),
      'staff_low_stock:' || v.sku || ':' || to_char(now(), 'YYYY-MM-DD'));
  end if;

  if new.qty > 0 and before_available <= 0 and now_available > 0 then
    select * into p from public.products where id = v.product_id;
    for a in
      select * from public.stock_alerts
      where status = 'pending' and kind = 'back_in_stock'
        and (variant_id = v.id or (variant_id is null and product_id = v.product_id))
    loop
      perform public.enqueue_notification('back_in_stock',
        jsonb_build_object('product_slug', p.slug, 'variant_id', v.id, 'alert_id', a.id),
        coalesce(a.email, (select email from public.profiles where id = a.user_id)),
        a.phone, a.user_id, null, 'back_in_stock:' || a.id, now(),
        a.channel = 'whatsapp', a.channel = 'sms');
      update public.stock_alerts set status = 'sent', sent_at = now() where id = a.id;
    end loop;
  end if;
  return null;
end;
$$;
create trigger stock_movements_alerts after insert on public.stock_movements
  for each row execute function public.after_stock_movement_alerts();

-- ---------------------------------------------------------------------------
-- Search (typo tolerant: 'bacarat' finds 'baccarat')
-- ---------------------------------------------------------------------------
create or replace function public.search_products(q text, lim integer default 24)
returns table (product_id uuid, score real)
language sql
stable
set search_path = public, extensions
as $$
  with term as (select lower(public.f_unaccent(btrim(q))) as t)
  select p.id,
         greatest(
           similarity(public.f_unaccent(p.search_text), term.t),
           word_similarity(term.t, public.f_unaccent(p.search_text)),
           case when exists (select 1 from unnest(p.key_notes) n where lower(n) like '%' || term.t || '%') then 0.45 else 0 end,
           case when public.f_unaccent(p.search_text) like '%' || term.t || '%' then 0.9 else 0 end
         )::real as score
  from public.products p, term
  where p.status = 'published' and length(term.t) > 0
    and (
      public.f_unaccent(p.search_text) like '%' || term.t || '%'
      or word_similarity(term.t, public.f_unaccent(p.search_text)) > 0.4
      or exists (select 1 from unnest(p.key_notes) n where lower(n) like '%' || term.t || '%')
    )
  order by score desc, p.rating_count desc
  limit lim;
$$;

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
create or replace function public.link_guest_orders(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  mail text;
  n integer;
begin
  select lower(email) into mail from auth.users where id = p_user_id;
  if mail is null then
    return 0;
  end if;
  update public.orders set user_id = p_user_id where user_id is null and lower(email) = mail;
  get diagnostics n = row_count;
  update public.returns set user_id = p_user_id where user_id is null and lower(email) = mail;
  update public.stock_alerts set user_id = p_user_id where user_id is null and lower(email) = mail;
  update public.newsletter_subscribers set user_id = p_user_id where user_id is null and lower(email) = mail;
  return n;
end;
$$;

-- New sign-up: profile, default role, guest orders linked. Replaces both old trigger functions.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, first_name, avatar_url, referral_code)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'first_name', ''),
    new.raw_user_meta_data ->> 'avatar_url',
    upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8))
  )
  on conflict (id) do update set email = excluded.email;

  insert into public.user_roles (user_id, role_id)
  select new.id, r.id from public.roles r where r.role_name = 'user' limit 1
  on conflict do nothing;

  perform public.link_guest_orders(new.id);
  return new;
end;
$$;

-- The old trigger function name is kept (whichever trigger exists keeps working).
create or replace function public.handle_user_default_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, avatar_url, referral_code)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'avatar_url', upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8)))
  on conflict (id) do update set email = excluded.email;
  insert into public.user_roles (user_id, role_id)
  select new.id, r.id from public.roles r where r.role_name = 'user' limit 1
  on conflict do nothing;
  perform public.link_guest_orders(new.id);
  return new;
end;
$$;

-- Staff role changes: only one role per user; the role is synced to app_metadata
-- by the existing sync_user_role_to_metadata trigger.
create or replace function public.set_staff_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid integer;
begin
  select id into rid from public.roles where role_name = coalesce(p_role, 'user');
  if rid is null then
    raise exception 'Unknown role %', p_role using errcode = 'P0001';
  end if;
  delete from public.user_roles where user_id = p_user_id;
  insert into public.user_roles (user_id, role_id) values (p_user_id, rid);
end;
$$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
revoke execute on function public.price_cart_line(public.cart_lines) from public, anon, authenticated;
revoke execute on function public.delivery_fee(text, integer) from public, anon, authenticated;
revoke execute on function public.check_discount(text, integer, text, uuid, boolean) from public, anon, authenticated;
revoke execute on function public.quote_cart(uuid, text) from public, anon, authenticated;
revoke execute on function public.place_order(uuid, jsonb, jsonb, jsonb, public.payment_method) from public, anon, authenticated;
revoke execute on function public.transition_order(uuid, public.order_status, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.mark_order_paid(text, integer, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.expire_unpaid_orders() from public, anon, authenticated;
revoke execute on function public.transition_return(uuid, public.return_status, uuid, text) from public, anon, authenticated;
revoke execute on function public.link_guest_orders(uuid) from public, anon, authenticated;
revoke execute on function public.set_staff_role(uuid, text) from public, anon, authenticated;
revoke execute on function public.enqueue_notification(text, jsonb, text, text, uuid, uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
revoke execute on function public.notify_staff(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.search_products(text, integer) to anon, authenticated;
