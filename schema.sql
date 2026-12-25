-- Run this in Supabase Dashboard > SQL Editor
create table if not exists public.growth_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.growth_profiles enable row level security;
drop policy if exists "Users can read their own growth profile" on public.growth_profiles;
create policy "Users can read their own growth profile" on public.growth_profiles
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert their own growth profile" on public.growth_profiles;
create policy "Users can insert their own growth profile" on public.growth_profiles
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own growth profile" on public.growth_profiles;
create policy "Users can update their own growth profile" on public.growth_profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
