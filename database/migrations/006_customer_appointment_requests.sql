do $$
begin
  if to_regclass('public.wedding_appointments') is null then
    raise exception 'Apply migration 005_wedding_appointments.sql before this migration.';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'wedding_appointments' and column_name = 'wedding_date'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'wedding_appointments' and column_name = 'appointment_date'
  ) then
    alter table public.wedding_appointments rename column wedding_date to appointment_date;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'wedding_appointments' and column_name = 'wedding_time'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'wedding_appointments' and column_name = 'appointment_time'
  ) then
    alter table public.wedding_appointments rename column wedding_time to appointment_time;
  end if;
end $$;

alter table public.wedding_appointments
  drop constraint if exists wedding_appointments_status_check;

update public.wedding_appointments
set status = 'approved'
where status = 'confirmed';

alter table public.wedding_appointments
  add constraint wedding_appointments_status_check
  check (status in ('pending', 'approved', 'rejected', 'completed', 'cancelled'));

revoke all on public.wedding_appointments from public, anon;
grant select, insert, update, delete on public.wedding_appointments to authenticated;
grant insert (bride_name, partner_name, contact_email, contact_phone, appointment_date, appointment_time, venue_name, notes)
  on public.wedding_appointments to anon;
drop policy if exists wedding_appointments_public_request on public.wedding_appointments;
create policy wedding_appointments_public_request on public.wedding_appointments
  for insert to anon
  with check (
    status = 'pending'
    and length(btrim(bride_name)) between 1 and 120
    and length(btrim(partner_name)) between 1 and 120
    and contact_email is not null
    and length(btrim(contact_email)) between 3 and 254
    and btrim(contact_email) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    and appointment_time is not null
    and (contact_phone is null or length(contact_phone) <= 40)
    and length(venue_name) <= 180
    and (notes is null or length(notes) <= 4000)
  );

notify pgrst, 'reload schema';
