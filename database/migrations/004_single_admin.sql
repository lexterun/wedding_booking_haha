-- Restrict this deployment to one administrator account.
do $$
declare
  account_count integer;
begin
  select count(*) into account_count from auth.users;
  if account_count > 1 then
    raise exception 'This deployment has multiple auth users. Remove or migrate extra accounts before applying the single-admin migration.';
  end if;

  if account_count = 1 then
    insert into public.profiles (id, full_name, avatar_url, role)
    select id,
      coalesce(raw_user_meta_data->>'full_name', email),
      raw_user_meta_data->>'avatar_url',
      'admin'::public.app_role
    from auth.users
    on conflict (id) do update set role = 'admin';
  end if;
end $$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(746291048);
  if exists (select 1 from public.profiles) then
    raise exception 'This application allows only one administrator account.';
  end if;

  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'avatar_url',
    'admin'
  );
  return new;
end;
$$;

drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "users can view their own profile"
on public.profiles for select
using (auth.uid() = id);

revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;
