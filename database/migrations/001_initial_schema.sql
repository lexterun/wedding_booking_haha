create extension if not exists pgcrypto;

create type public.app_role as enum ('customer', 'vendor', 'admin');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null,
  description text,
  address text,
  city text,
  phone text,
  website text,
  is_verified boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  category_id uuid references public.service_categories(id) on delete set null,
  name text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  currency text not null default 'USD',
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.availability (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  available_date date not null,
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint availability_valid_time check (end_time > start_time),
  unique (vendor_id, available_date, start_time, end_time)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  vendor_id uuid not null references public.vendors(id) on delete restrict,
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  status public.booking_status not null default 'pending',
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  currency text not null default 'USD',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint booking_valid_time check (end_time > start_time)
);

create table public.booking_services (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  primary key (booking_id, service_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'USD',
  status public.payment_status not null default 'pending',
  payment_provider text,
  provider_reference text unique,
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index vendors_profile_id_idx on public.vendors(profile_id);
create index vendors_city_idx on public.vendors(city);
create index services_vendor_id_idx on public.services(vendor_id);
create index services_category_id_idx on public.services(category_id);
create index services_active_idx on public.services(is_active);
create index availability_vendor_date_idx on public.availability(vendor_id, available_date);
create index bookings_customer_id_idx on public.bookings(customer_id);
create index bookings_vendor_id_idx on public.bookings(vendor_id);
create index bookings_date_status_idx on public.bookings(booking_date, status);
create index reviews_vendor_id_idx on public.reviews(vendor_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$; 
create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.vendors enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.availability enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_services enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;

create policy "profiles are publicly readable"
on public.profiles for select
using (true);

create policy "users can update their profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "active vendors are publicly readable"
on public.vendors for select
using (true);

create policy "vendors can insert their record"
on public.vendors for insert
with check (
  auth.uid() = profile_id
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'vendor'
  )
);

create policy "vendors can update their record"
on public.vendors for update
using (auth.uid() = profile_id)
with check (auth.uid() = profile_id);

create policy "service categories are publicly readable"
on public.service_categories for select
using (true);

create policy "admins can manage service categories"
on public.service_categories for all
using (public.is_admin())
with check (public.is_admin());

create policy "active services are publicly readable"
on public.services for select
using (is_active);

create policy "vendors can manage their services"
on public.services for all
using (
  exists (
    select 1 from public.vendors
    where vendors.id = services.vendor_id
      and vendors.profile_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.vendors
    where vendors.id = services.vendor_id
      and vendors.profile_id = auth.uid()
  )
);

create policy "availability is publicly readable"
on public.availability for select
using (is_available);

create policy "vendors can manage their availability"
on public.availability for all
using (
  exists (
    select 1 from public.vendors
    where vendors.id = availability.vendor_id
      and vendors.profile_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.vendors
    where vendors.id = availability.vendor_id
      and vendors.profile_id = auth.uid()
  )
);

create policy "customers can view their bookings"
on public.bookings for select
using (
  auth.uid() = customer_id
  or exists (
    select 1 from public.vendors
    where vendors.id = bookings.vendor_id
      and vendors.profile_id = auth.uid()
  )
  or public.is_admin()
);

create policy "customers can create bookings"
on public.bookings for insert
with check (auth.uid() = customer_id);

create policy "booking participants can update bookings"
on public.bookings for update
using (
  auth.uid() = customer_id
  or exists (
    select 1 from public.vendors
    where vendors.id = bookings.vendor_id
      and vendors.profile_id = auth.uid()
  )
  or public.is_admin()
);

create policy "booking participants can view booking services"
on public.booking_services for select
using (
  exists (
    select 1 from public.bookings
    where bookings.id = booking_services.booking_id
      and (
        bookings.customer_id = auth.uid()
        or exists (
          select 1 from public.vendors
          where vendors.id = bookings.vendor_id
            and vendors.profile_id = auth.uid()
        )
        or public.is_admin()
      )
  )
);

create policy "customers can manage booking services"
on public.booking_services for all
using (
  exists (
    select 1 from public.bookings
    where bookings.id = booking_services.booking_id
      and bookings.customer_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.bookings
    where bookings.id = booking_services.booking_id
      and bookings.customer_id = auth.uid()
  )
);

create policy "booking participants can view payments"
on public.payments for select
using (
  exists (
    select 1 from public.bookings
    where bookings.id = payments.booking_id
      and (+
        bookings.customer_id = auth.uid()
        or exists (
          select 1 from public.vendors
          where vendors.id = bookings.vendor_id
            and vendors.profile_id = auth.uid()
        )
        or public.is_admin()
      )
  ) qwasz
);

create policy "reviews are publicly readable"
on public.reviews for select
using (true);

create policy "customers can create a review"
on public.reviews for insert
with check (
  auth.uid() = customer_id
  and exists (
    select 1
    from public.bookings
    where bookings.id = reviews.booking_id
      and bookings.customer_id = auth.uid()
      and bookings.vendor_id = reviews.vendor_id
      and bookings.status = 'completed'
  )
);

create policy "customers can update their review"
on public.reviews for update
using (auth.uid() = customer_id)
with check (auth.uid() = customer_id);

create policy "customers can delete their review"
on public.reviews for delete
using (auth.uid() = customer_id);

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('vendor-images', 'vendor-images', true)
on conflict (id) do nothing;

create policy "avatars are publicly readable"
on storage.objects for select
using (bucket_id = 'avatars');

create policy "users can upload their avatar"
on storage.objects for insert
with check (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "users can update their avatar"
on storage.objects for update
using (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "users can delete their avatar"
on storage.objects for delete
using (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "vendor images are publicly readable"
on storage.objects for select
using (bucket_id = 'vendor-images');

create policy "vendors can upload their images"
on storage.objects for insert
with check (
  bucket_id = 'vendor-images'
  and exists (
    select 1
    from public.vendorscd
    where vendors.profile_id = auth.uid()
      and vendors.id::text = (storage.foldername(name))[1]
  )
);

create policy "vendors can update their images"
on storage.objects for update
using (
  bucket_id = 'vendor-images'
  and exists (
    select 1
    from public.vendors
    where vendors.profile_id = auth.uid()
      and vendors.id::text = (storage.foldername(name))[1]
  )
);

create policy "vendors can delete their images"
on storage.objects for delete
using (
  bucket_id = 'vendor-images'
  and exists (
    select 1
    from public.vendors
    where vendors.profile_id = auth.uid()
      and vendors.id::text = (storage.foldername(name))[1]
  )
);

