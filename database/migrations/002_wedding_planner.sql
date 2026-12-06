-- Wedding planning workspace, isolated by Supabase Auth user.
-- Apply after 001_initial_schema.sql. This migration does not alter existing booking data.
create table if not exists public.weddings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  bride_name text not null default '',
  partner_name text not null default '',
  wedding_date date,
  venue_name text not null default '',
  total_budget numeric(12,2) not null default 0 check (total_budget >= 0),
  wedding_style text not null default '',
  currency text not null default 'USD',
  legacy_imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wedding_guests (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  full_name text not null, email text, phone text, guest_group text not null default 'Other',
  rsvp_status text not null default 'Pending' check (rsvp_status in ('Pending','Invited','Confirmed','Declined')),
  invitation_status text not null default 'Not sent' check (invitation_status in ('Not sent','Sent','Delivered')),
  meal_preference text, plus_one boolean not null default false, plus_one_name text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.wedding_vendors (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null, category text not null default 'Other', service_description text, contact_name text,
  email text, phone text, website text, contract_amount numeric(12,2) not null default 0 check(contract_amount >= 0),
  amount_paid numeric(12,2) not null default 0 check(amount_paid >= 0 and amount_paid <= contract_amount),
  payment_status text generated always as (case when amount_paid=0 then 'Unpaid' when amount_paid>=contract_amount then 'Paid' else 'Partially paid' end) stored,
  payment_due_date date, booking_status text not null default 'Considering' check(booking_status in ('Considering','Contacted','Booked','Cancelled')),
  contract_url text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.wedding_expenses (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  vendor_id uuid, name text not null, category text not null default 'Other', expense_date date,
  amount numeric(12,2) not null default 0 check(amount >= 0), amount_paid numeric(12,2) not null default 0 check(amount_paid >= 0 and amount_paid <= amount),
  payment_status text generated always as (case when amount_paid=0 then 'Unpaid' when amount_paid>=amount then 'Paid' else 'Partially paid' end) stored,
  payment_due_date date, payment_method text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id),
  constraint wedding_expenses_vendor_fk foreign key(vendor_id,wedding_id) references public.wedding_vendors(id,wedding_id) on delete set null (vendor_id)
);
create table if not exists public.wedding_seating_tables (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null, capacity integer not null default 8 check(capacity > 0), position_x numeric(7,2) not null default 0, position_y numeric(7,2) not null default 0,
  notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id), unique(wedding_id,name)
);
create table if not exists public.wedding_seating_assignments (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_id uuid not null, is_plus_one boolean not null default false, table_id uuid not null, seat_label text, created_at timestamptz not null default now(),
  unique(guest_id,is_plus_one), foreign key(guest_id,wedding_id) references public.wedding_guests(id,wedding_id) on delete cascade,
  foreign key(table_id,wedding_id) references public.wedding_seating_tables(id,wedding_id) on delete cascade
);
create table if not exists public.wedding_timeline_events (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  title text not null, description text, starts_at timestamptz not null, ends_at timestamptz, location text, responsible_person text,
  is_complete boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id),
  check(ends_at is null or ends_at >= starts_at)
);
create table if not exists public.wedding_day_tasks (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  title text not null, description text, task_time time, location text, responsible_person text, is_complete boolean not null default false,
  is_reminder boolean not null default false, sort_order integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.wedding_party_members (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  full_name text not null, role text not null default 'Bridesmaid', email text, phone text, responsibilities text, outfit text, preparation_task text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.honeymoon_items (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  title text not null, item_type text not null default 'Activity' check(item_type in ('Destination','Flight','Hotel','Transport','Activity','Reminder','Expense','Other')),
  starts_at timestamptz, location text, confirmation_code text, booking_status text not null default 'Planned' check(booking_status in ('Planned','Booked','Paid','Cancelled')),
  amount numeric(12,2) not null default 0 check(amount >= 0), notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.gift_registry_items (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null, description text, price numeric(12,2) not null default 0 check(price >= 0), image_url text,
  item_url text, is_purchased boolean not null default false, purchased_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.shared_expenses (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null, description text, total_amount numeric(12,2) not null default 0 check(total_amount >= 0), expense_date date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.shared_expense_contributions (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  expense_id uuid not null, participant_name text not null, share_amount numeric(12,2) not null default 0 check(share_amount >= 0),
  amount_paid numeric(12,2) not null default 0 check(amount_paid >= 0 and amount_paid <= share_amount), notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(expense_id,participant_name), foreign key(expense_id,wedding_id) references public.shared_expenses(id,wedding_id) on delete cascade
);
create table if not exists public.packing_items (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null, category text not null default 'Other', list_owner text not null default 'Shared' check(list_owner in ('Bride','Groom','Partner','Shared','Honeymoon')),
  quantity integer not null default 1 check(quantity > 0), is_packed boolean not null default false, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.wedding_notes (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  title text not null, body text not null default '', category text not null default 'General',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,wedding_id)
);
create table if not exists public.wedding_activity (
  id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
  message text not null, created_at timestamptz not null default now()
);

create index if not exists wedding_guests_rsvp_idx on public.wedding_guests(wedding_id,rsvp_status);
create index if not exists wedding_expenses_date_idx on public.wedding_expenses(wedding_id,expense_date desc);
create index if not exists wedding_vendors_category_idx on public.wedding_vendors(wedding_id,category);
create index if not exists wedding_timeline_starts_idx on public.wedding_timeline_events(wedding_id,starts_at);
create index if not exists wedding_activity_recent_idx on public.wedding_activity(wedding_id,created_at desc);

grant select,insert,update,delete on public.weddings,public.wedding_guests,public.wedding_vendors,public.wedding_expenses,
  public.wedding_seating_tables,public.wedding_seating_assignments,public.wedding_timeline_events,public.wedding_day_tasks,
  public.wedding_party_members,public.honeymoon_items,public.gift_registry_items,public.shared_expenses,
  public.shared_expense_contributions,public.packing_items,public.wedding_notes,public.wedding_activity to authenticated;
revoke all on public.weddings,public.wedding_guests,public.wedding_vendors,public.wedding_expenses,
  public.wedding_seating_tables,public.wedding_seating_assignments,public.wedding_timeline_events,public.wedding_day_tasks,
  public.wedding_party_members,public.honeymoon_items,public.gift_registry_items,public.shared_expenses,
  public.shared_expense_contributions,public.packing_items,public.wedding_notes,public.wedding_activity from anon;
revoke insert,update on public.wedding_seating_assignments from authenticated;

create or replace function public.owns_wedding(target_wedding uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.weddings where id=target_wedding and owner_id=auth.uid()); $$;
revoke all on function public.owns_wedding(uuid) from public;
grant execute on function public.owns_wedding(uuid) to authenticated;

alter table public.weddings enable row level security;
drop policy if exists weddings_owner_all on public.weddings;
create policy weddings_owner_all on public.weddings for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());

do $$
declare tbl text;
begin
  foreach tbl in array array[
    'wedding_guests','wedding_vendors','wedding_expenses','wedding_seating_tables','wedding_seating_assignments',
    'wedding_timeline_events','wedding_day_tasks','wedding_party_members','honeymoon_items','gift_registry_items',
    'shared_expenses','shared_expense_contributions','packing_items','wedding_notes','wedding_activity'
  ] loop
    execute format('alter table public.%I enable row level security',tbl);
    execute format('drop policy if exists %I on public.%I',tbl||'_owner_all',tbl);
    execute format('create policy %I on public.%I for all using(public.owns_wedding(wedding_id)) with check(public.owns_wedding(wedding_id))',tbl||'_owner_all',tbl);
  end loop;
end $$;

create or replace function public.assign_wedding_guest(p_wedding_id uuid, p_guest_id uuid, p_table_id uuid, p_is_plus_one boolean default false)
returns public.wedding_seating_assignments
language plpgsql security definer set search_path=public,pg_temp
as $$
declare table_capacity integer; occupied integer; result public.wedding_seating_assignments;
begin
  if not public.owns_wedding(p_wedding_id) then raise exception 'Not authorized.'; end if;
  select capacity into table_capacity from public.wedding_seating_tables
  where id=p_table_id and wedding_id=p_wedding_id for update;
  if table_capacity is null then raise exception 'Choose a valid table.'; end if;
  if not exists(select 1 from public.wedding_guests where id=p_guest_id and wedding_id=p_wedding_id) then
    raise exception 'Choose a guest from this wedding.';
  end if;
  if p_is_plus_one and not exists(select 1 from public.wedding_guests where id=p_guest_id and wedding_id=p_wedding_id and plus_one) then
    raise exception 'This guest does not have a plus-one.';
  end if;
  select count(*) into occupied from public.wedding_seating_assignments
  where table_id=p_table_id and wedding_id=p_wedding_id and not (guest_id=p_guest_id and is_plus_one=p_is_plus_one);
  if occupied >= table_capacity then raise exception 'This table has no seats remaining.'; end if;
  insert into public.wedding_seating_assignments(wedding_id,guest_id,is_plus_one,table_id)
  values(p_wedding_id,p_guest_id,p_is_plus_one,p_table_id)
  on conflict(guest_id,is_plus_one) do update set table_id=excluded.table_id
  returning * into result;
  return result;
end;
$$;
grant execute on function public.assign_wedding_guest(uuid,uuid,uuid,boolean) to authenticated;

create or replace function public.replace_shared_expense_contributions(p_wedding_id uuid, p_expense_id uuid, p_contributions jsonb)
returns setof public.shared_expense_contributions
language plpgsql security invoker set search_path=public
as $$
begin
  if not public.owns_wedding(p_wedding_id) then raise exception 'Not authorized.'; end if;
  if not exists(select 1 from public.shared_expenses where id=p_expense_id and wedding_id=p_wedding_id) then
    raise exception 'Shared expense was not found.';
  end if;
  delete from public.shared_expense_contributions where expense_id=p_expense_id and wedding_id=p_wedding_id;
  return query
  insert into public.shared_expense_contributions(wedding_id,expense_id,participant_name,share_amount,amount_paid,notes)
  select p_wedding_id,p_expense_id,trim(value->>'participant_name'),
         coalesce(nullif(value->>'share_amount','')::numeric,0),coalesce(nullif(value->>'amount_paid','')::numeric,0),value->>'notes'
  from jsonb_array_elements(coalesce(p_contributions,'[]'::jsonb)) as items(value)
  where trim(coalesce(value->>'participant_name',''))<>''
  returning *;
end;
$$;
grant execute on function public.replace_shared_expense_contributions(uuid,uuid,jsonb) to authenticated;

-- Reuse the existing updated_at trigger function from migration 001.
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'weddings','wedding_guests','wedding_vendors','wedding_expenses','wedding_seating_tables',
    'wedding_timeline_events','wedding_day_tasks','wedding_party_members','honeymoon_items','gift_registry_items',
    'shared_expenses','shared_expense_contributions','packing_items','wedding_notes'
  ] loop
    execute format('drop trigger if exists %I on public.%I',tbl||'_set_updated_at',tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()',tbl||'_set_updated_at',tbl);
  end loop;
end $$;
