-- Free samples are of our own perfumes only. Designer samples now exist (pick-your-own sets),
-- so the bag keeps just own-shelf product ids in carts.free_samples, whatever the client sends.
create or replace function public.carts_free_samples_own_only()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.free_samples is not null then
    new.free_samples := coalesce(array(
      select f.id from unnest(new.free_samples) with ordinality f(id, n)
      join public.products p on p.id = f.id and p.shelf = 'own'
      order by f.n
    ), '{}');
  end if;
  return new;
end;
$$;

drop trigger if exists carts_free_samples_own_only on public.carts;
create trigger carts_free_samples_own_only
before insert or update of free_samples on public.carts
for each row execute function public.carts_free_samples_own_only();

revoke execute on function public.carts_free_samples_own_only() from public, anon, authenticated;
