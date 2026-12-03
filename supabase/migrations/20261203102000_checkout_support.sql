-- Checkout support: when a shopper goes back from the payment page and checks
-- out again, the earlier unpaid order from the same bag is withdrawn quietly
-- (no "order cancelled" email) and its stock hold released.
create or replace function public.supersede_unpaid_orders(p_cart_id uuid)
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
    where cart_id = p_cart_id and status = 'awaiting_payment'
    for update
  loop
    update public.orders
      set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Replaced by a new checkout', expires_at = null
      where id = o.id;
    insert into public.order_events (order_id, from_status, to_status, kind, note, actor_kind)
      values (o.id, 'awaiting_payment', 'cancelled', 'status', 'Replaced by a new checkout', 'system');
    delete from public.stock_reservations where order_id = o.id;
    update public.payments set status = 'abandoned' where order_id = o.id and status = 'pending';
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke execute on function public.supersede_unpaid_orders(uuid) from public, anon, authenticated;
