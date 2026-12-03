-- The existing role-sync trigger used unqualified table names and no search_path,
-- so it failed when called from functions with search_path = ''.
create or replace function public.sync_user_role_to_metadata()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update auth.users
  set raw_app_meta_data = jsonb_set(
    coalesce(raw_app_meta_data, '{}'::jsonb),
    '{role}',
    to_jsonb((select r.role_name from public.roles r where r.id = new.role_id))
  )
  where id = new.user_id;
  return new;
end;
$$;

create or replace function public.get_user_role(user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.role_name
  from public.roles r
  join public.user_roles ur on ur.role_id = r.id
  where ur.user_id = get_user_role.user_id
  limit 1;
$$;
