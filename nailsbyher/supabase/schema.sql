create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (service in ('Manicure', 'Pedicure', 'Extensions', 'Other')),
  booking_date date not null,
  booking_time time not null,
  phone text not null,
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists bookings_user_date_idx on public.bookings (user_id, booking_date desc, booking_time desc);
create unique index if not exists bookings_active_slot_idx on public.bookings (booking_date, booking_time) where status in ('pending', 'confirmed');
alter table public.bookings enable row level security;

drop policy if exists "Customers read their own bookings" on public.bookings;
create policy "Customers read their own bookings" on public.bookings
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Customers create their own bookings" on public.bookings;
create policy "Customers create their own bookings" on public.bookings
  for insert to authenticated with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Customers cancel their pending bookings" on public.bookings;
create policy "Customers cancel their pending bookings" on public.bookings
  for delete to authenticated using (auth.uid() = user_id and status = 'pending');

revoke all on public.bookings from anon;
grant select, insert, delete on public.bookings to authenticated;
