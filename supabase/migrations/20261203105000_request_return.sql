-- A shopper asks to return lines from a delivered order. Every rule is checked
-- here (the form checks too, but this is the one that counts):
--   * the order is theirs and delivered;
--   * change of mind within returns.window_days, faults within damage_report_hours;
--   * lines belong to the order, are paid top-level lines, qty within what was bought;
--   * refund = share of each line's total, less the pickup fee; delivery not refunded.
create or replace function public.request_return(
  p_order_id uuid,
  p_user_id uuid,
  p_lines jsonb,                 -- [{ "order_line_id": uuid, "qty": int }]
  p_kind text,
  p_reason text,
  p_detail text,
  p_condition text,
  p_method text,
  p_refund_to public.refund_destination
)
returns public.returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  rules jsonb := public.setting('returns');
  window_days integer := coalesce((rules ->> 'window_days')::integer, 14);
  fault_hours integer := coalesce((rules ->> 'damage_report_hours')::integer, 48);
  fee integer;
  rt public.returns;
  pick jsonb;
  ln public.order_lines;
  q integer;
  refund integer := 0;
  n integer := 0;
  is_fault boolean := p_kind in ('damaged', 'leaking', 'wrong_item');
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or o.user_id is distinct from p_user_id then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if o.status <> 'delivered' or o.delivered_at is null then
    raise exception 'This order can''t be returned now' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.returns where order_id = o.id and status in ('requested', 'approved', 'received')) then
    raise exception 'There''s already a return open for this order' using errcode = 'P0001';
  end if;
  if is_fault then
    if now() > o.delivered_at + make_interval(hours => fault_hours) then
      raise exception 'Faults must be reported within % hours of delivery', fault_hours using errcode = 'P0001';
    end if;
  elsif p_kind in ('counterfeit_concern', 'other') then
    if now() > o.delivered_at + make_interval(days => window_days) and now() > o.delivered_at + make_interval(hours => fault_hours) then
      raise exception 'The return window for this order has closed' using errcode = 'P0001';
    end if;
  else
    if now() > o.delivered_at + make_interval(days => window_days) then
      raise exception 'The %-day return window for this order has closed', window_days using errcode = 'P0001';
    end if;
    if p_condition <> 'unopened' then
      raise exception 'Opened bottles can only come back if something is wrong with them' using errcode = 'P0001';
    end if;
  end if;

  select coalesce((m ->> 'fee_ngn')::integer, 0) into fee
  from jsonb_array_elements(rules -> 'methods') m where m ->> 'id' = p_method;
  if fee is null then
    raise exception 'Choose how the bottle comes back' using errcode = 'P0001';
  end if;
  if is_fault then
    fee := 0;  -- our mistake: pickup is on us
  end if;

  insert into public.returns (order_id, user_id, email, reason, reason_detail, kind, condition, method, method_fee_ngn, refund_to)
  values (o.id, p_user_id, o.email, p_reason, nullif(btrim(p_detail), ''), p_kind, p_condition, p_method, fee, p_refund_to)
  returning * into rt;

  for pick in select * from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) loop
    select * into ln from public.order_lines
    where id = (pick ->> 'order_line_id')::uuid and order_id = o.id and parent_line_id is null and not is_free_sample;
    if not found then
      raise exception 'That item isn''t part of this order' using errcode = 'P0001';
    end if;
    q := least(greatest(coalesce((pick ->> 'qty')::integer, 1), 1), ln.qty);
    insert into public.return_lines (return_id, order_line_id, qty) values (rt.id, ln.id, q);
    refund := refund + round(ln.line_total_ngn::numeric * q / ln.qty)::integer;
    n := n + 1;
  end loop;
  if n = 0 then
    raise exception 'Choose at least one item' using errcode = 'P0001';
  end if;

  update public.returns set refund_ngn = greatest(refund - fee, 0) where id = rt.id returning * into rt;
  insert into public.return_events (return_id, from_status, to_status, note, actor_id)
  values (rt.id, null, 'requested', p_reason, p_user_id);

  perform public.transition_order(o.id, 'return_requested', p_user_id, 'Return ' || rt.number || ' requested', 'customer');
  perform public.notify_staff('staff_return_requested',
    jsonb_build_object('return_id', rt.id, 'number', rt.number, 'order_number', o.number, 'reason', p_reason, 'kind', p_kind),
    'staff_return_requested:' || rt.number);
  return rt;
end;
$$;
revoke execute on function public.request_return(uuid, uuid, jsonb, text, text, text, text, text, public.refund_destination) from public, anon, authenticated;
