-- A staff draft bag belongs to no shopper yet: it has neither an account nor a guest cookie.
alter table public.carts drop constraint if exists carts_check;
alter table public.carts add constraint carts_owner_check
  check (user_id is not null or guest_token is not null or staff_draft);
