create table if not exists public.wedding_appointments (
  id uuid primary key default gen_random_uuid(),
  bride_name text not null,
  partner_name text not null,
  contact_email text,
  contact_phone text,
  wedding_date date not null,
  wedding_time time,
  venue_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists wedding_appointments_date_idx
  on public.wedding_appointments(wedding_date, wedding_time);

grant select, insert, update, delete on public.wedding_appointments to authenticated;
revoke all on public.wedding_appointments from anon;

alter table public.wedding_appointments enable row level security;
drop policy if exists wedding_appointments_admin_all on public.wedding_appointments;
create policy wedding_appointments_admin_all on public.wedding_appointments
  for all using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists wedding_appointments_set_updated_at on public.wedding_appointments;
create trigger wedding_appointments_set_updated_at
  before update on public.wedding_appointments
  for each row execute function public.set_updated_at();
