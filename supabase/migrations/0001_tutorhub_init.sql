-- TutorHub Supabase setup
-- Run this in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).

-- Extensions
create extension if not exists "pgcrypto";

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  bio text,
  student_id text,
  campus text default 'USTP Villanueva Campus',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Sessions
create table if not exists public.sessions (
  id bigint generated always as identity primary key,
  tutor_id uuid references public.profiles(id) on delete set null,
  tutor_name text,
  subject text not null,
  description text,
  course text,
  category text,
  date date not null,
  start_time time not null,
  end_time time not null,
  location text,
  seats integer default 0,
  color text default '#2563EB',
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

-- Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id bigint not null references public.sessions(id) on delete cascade,
  topic text,
  status text not null default 'booked' check (status in ('booked', 'cancelled', 'completed')),
  checked_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_bookings_user_id on public.bookings(user_id);
create index if not exists idx_bookings_session_id on public.bookings(session_id);
create index if not exists idx_sessions_date on public.sessions(date);

-- Partial unique index to prevent duplicate active bookings
create unique index if not exists uniq_active_booking
  on public.bookings(user_id, session_id)
  where status = 'booked';

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

-- Auto-create profile on new auth user
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, student_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    new.raw_user_meta_data->>'student_id'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.bookings enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Sessions policies (authenticated can read)
drop policy if exists "sessions_select_authenticated" on public.sessions;
create policy "sessions_select_authenticated" on public.sessions
  for select to authenticated using (true);

-- Bookings policies
drop policy if exists "bookings_select_own" on public.bookings;
create policy "bookings_select_own" on public.bookings
  for select using (auth.uid() = user_id);

drop policy if exists "bookings_insert_own" on public.bookings;
create policy "bookings_insert_own" on public.bookings
  for insert with check (auth.uid() = user_id);

drop policy if exists "bookings_update_own" on public.bookings;
create policy "bookings_update_own" on public.bookings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage bucket for avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "avatars_select_public" on storage.objects;
create policy "avatars_select_public" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Seed sessions (optional)
insert into public.sessions (tutor_name, subject, description, course, category, date, start_time, end_time, location, seats, color, latitude, longitude)
values
  ('Ana Cruz', 'Data Structures', 'Review arrays, linked lists, stacks, queues and trees with guided practice problems.', 'BSIT 4', 'Programming', current_date + interval '1 day', '15:00', '16:30', 'Lab 2', 8, '#2563EB', 8.579, 124.788),
  ('Miguel Santos', 'Calculus 1', 'Limits, derivatives and basic integration with step-by-step worked examples.', 'BSCE 3', 'Math', current_date + interval '2 days', '14:00', '15:30', 'Room 204', 10, '#7C3AED', 8.579, 124.788),
  ('Lea Ramos', 'Web Development', 'HTML, CSS and JavaScript fundamentals through small hands-on web projects.', 'BSIT 3', 'Programming', current_date + interval '3 days', '13:00', '16:00', 'Lab 3', 12, '#2563EB', 8.579, 124.788),
  ('Carlo Reyes', 'General Physics', 'Mechanics, kinematics and basic electricity with lab-style problem solving.', 'BSEE 4', 'Science', current_date + interval '4 days', '10:00', '11:30', 'Room 105', 9, '#059669', 8.579, 124.788),
  ('Bea Lim', 'Technical Writing', 'Improve reports, proposals and research papers with clear academic writing.', 'BSEd 4', 'Languages', current_date + interval '5 days', '16:00', '17:30', 'Room 201', 15, '#D97706', 8.579, 124.788),
  ('Paolo Tan', 'Accounting Basics', 'Journal entries, ledgers and basic financial statements for beginners.', 'BSBA 3', 'Business', current_date + interval '6 days', '15:00', '17:00', 'Room 302', 11, '#DC2626', 8.579, 124.788),
  ('Nina Flores', 'Discrete Math', 'Logic, sets, relations, functions and introductory graph theory concepts.', 'BSCS 4', 'Math', current_date + interval '7 days', '14:00', '16:00', 'Room 203', 10, '#7C3AED', 8.579, 124.788),
  ('Ivan Garcia', 'Database Systems', 'Relational design, SQL queries and normalization with practical exercises.', 'BSIT 4', 'Programming', current_date + interval '8 days', '09:00', '12:00', 'Lab 1', 8, '#2563EB', 8.579, 124.788)
on conflict do nothing;