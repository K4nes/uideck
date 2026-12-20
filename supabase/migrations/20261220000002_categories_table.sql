-- =============================================================================
-- UIDeck — Standalone categories table for cross-device sync
-- =============================================================================
-- Stores user-created categories independently of libraries.categories so
-- empty (0-library) categories persist and sync across browsers and devices.

begin;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint categories_name_length check (char_length(trim(name)) between 1 and 40)
);

create unique index if not exists idx_categories_user_name_lower
  on public.categories (user_id, lower(name));

create index if not exists idx_categories_user_created
  on public.categories (user_id, created_at asc);

alter table public.categories enable row level security;

drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
  on public.categories for select
  using (auth.uid() = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  using (auth.uid() = user_id);

-- Backfill any distinct categories already saved on existing libraries.
insert into public.categories (user_id, name)
select distinct
  l.user_id,
  trim(cat)
from public.libraries l
cross join unnest(l.categories) as cat
where char_length(trim(cat)) between 1 and 40
on conflict (user_id, lower(name)) do nothing;

commit;
