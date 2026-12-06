-- Additional owner-specific celebrations, separate from the active planner wedding.
create table if not exists public.wedding_celebrations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  bride_name text not null default '',
  partner_name text not null default '',
  wedding_date date,
  venue_name text not null default '',
  total_budget numeric(12,2) not null default 0 check (total_budget >= 0),
  wedding_style text not null default '',
  photo_data text check (
    photo_data is null or (
      octet_length(photo_data) <= 4200000
      and photo_data ~ '^data:image/(png|jpeg|webp|gif);base64,'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists wedding_celebrations_owner_created_idx
  on public.wedding_celebrations(owner_id, created_at);

grant select, insert, update, delete on public.wedding_celebrations to authenticated;
revoke all on public.wedding_celebrations from anon;

alter table public.wedding_celebrations enable row level security;
drop policy if exists wedding_celebrations_owner_all on public.wedding_celebrations;
create policy wedding_celebrations_owner_all on public.wedding_celebrations
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop trigger if exists wedding_celebrations_set_updated_at on public.wedding_celebrations;
create trigger wedding_celebrations_set_updated_at
  before update on public.wedding_celebrations
  for each row execute function public.set_updated_at();
