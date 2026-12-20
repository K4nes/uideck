-- =============================================================================
-- UIDeck v0.1 Initial Schema, RLS Policies, Triggers & Storage Setup
-- =============================================================================
-- Apply via Supabase Dashboard -> SQL Editor (or `supabase db push`).
-- Safe to run on a fresh Supabase Postgres database.

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (
    char_length(username) between 3 and 32
    and username ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  )
);

create table if not exists public.libraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  domain text not null,
  name text not null,
  screenshot_url text,
  pricing text not null default 'free',
  stack text[] not null default '{}',
  categories text[] not null default '{}',
  search_keywords text[] not null default '{}',
  personal_note text,
  enrichment_status text not null default 'pending',
  enrichment_meta jsonb,
  created_at timestamptz not null default now(),
  constraint libraries_user_url_unique unique (user_id, url),
  constraint libraries_url_http check (url ~* '^https?://'),
  constraint libraries_name_length check (char_length(trim(name)) between 1 and 160),
  constraint libraries_pricing_valid check (pricing in ('free', 'freemium', 'paid')),
  constraint libraries_note_length check (
    personal_note is null or char_length(personal_note) <= 4000
  ),
  constraint libraries_enrichment_status_valid check (
    enrichment_status in ('pending', 'ready', 'failed')
  )
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  constraint collections_user_slug_unique unique (user_id, slug),
  constraint collections_name_length check (char_length(trim(name)) between 1 and 80),
  constraint collections_slug_format check (
    char_length(slug) between 1 and 80
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  )
);

create table if not exists public.collection_libraries (
  collection_id uuid not null references public.collections(id) on delete cascade,
  library_id uuid not null references public.libraries(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, library_id)
);

create table if not exists public.extension_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  label text not null,
  scopes text[] not null default array['capture:write', 'collections:read']::text[],
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint extension_tokens_label_length check (char_length(trim(label)) between 1 and 60),
  constraint extension_tokens_scopes_valid check (
    cardinality(scopes) >= 1
    and scopes <@ array['capture:write', 'collections:read']::text[]
  )
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------

create index if not exists idx_libraries_user_created
  on public.libraries (user_id, created_at desc);

create index if not exists idx_libraries_user_pricing
  on public.libraries (user_id, pricing);

create index if not exists idx_libraries_categories_gin
  on public.libraries using gin (categories);

create index if not exists idx_libraries_stack_gin
  on public.libraries using gin (stack);

create index if not exists idx_libraries_search_keywords_gin
  on public.libraries using gin (search_keywords);

create index if not exists idx_collections_user_created
  on public.collections (user_id, created_at desc);

create index if not exists idx_collections_public_lookup
  on public.collections (user_id, slug)
  where is_public = true;

create index if not exists idx_collection_libraries_library
  on public.collection_libraries (library_id);

create index if not exists idx_extension_tokens_active_hash
  on public.extension_tokens (token_hash)
  where revoked_at is null;

create index if not exists idx_extension_tokens_user
  on public.extension_tokens (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Auto-Generated Readable Username Trigger on First Sign-Up
-- -----------------------------------------------------------------------------

create or replace function public.generate_readable_username()
returns text
language plpgsql
as $$
declare
  adjectives text[] := array[
    'quiet', 'bright', 'calm', 'crisp', 'amber', 'silver', 'velvet', 'misty',
    'solar', 'nordic', 'linen', 'cedar', 'slate', 'ivory', 'lunar', 'coastal',
    'meadow', 'cobalt', 'ochre', 'pebble', 'willow', 'harbor', 'saffron', 'indigo'
  ];
  nouns text[] := array[
    'moss', 'pine', 'stone', 'brook', 'reed', 'ridge', 'cove', 'grove',
    'finch', 'crane', 'birch', 'fern', 'dune', 'cloud', 'spark', 'frame',
    'grid', 'prism', 'canvas', 'atelier', 'plinth', 'studio', 'folio', 'deck'
  ];
  adj text;
  noun text;
  suffix int;
  candidate text;
  attempt int := 0;
begin
  while attempt < 12 loop
    adj := adjectives[1 + floor(random() * array_length(adjectives, 1))::int];
    noun := nouns[1 + floor(random() * array_length(nouns, 1))::int];
    suffix := 10 + floor(random() * 90)::int;
    candidate := adj || '-' || noun || '-' || suffix::text;

    if not exists (select 1 from public.profiles where username = candidate) then
      return candidate;
    end if;

    attempt := attempt + 1;
  end loop;

  return 'deck-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 8);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, public.generate_readable_username())
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.libraries enable row level security;
alter table public.collections enable row level security;
alter table public.collection_libraries enable row level security;
alter table public.extension_tokens enable row level security;

-- profiles: owner can read/update; public can resolve handle only if user has >=1 public collection
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_select_public_shelf_owner" on public.profiles;
create policy "profiles_select_public_shelf_owner"
  on public.profiles for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.collections c
      where c.user_id = profiles.id
        and c.is_public = true
    )
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- libraries: strictly owner-only (public shelf reads go through get_public_collection RPC
-- so personal_note and enrichment_meta can never leak publicly)
drop policy if exists "libraries_select_own" on public.libraries;
create policy "libraries_select_own"
  on public.libraries for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "libraries_insert_own" on public.libraries;
create policy "libraries_insert_own"
  on public.libraries for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "libraries_update_own" on public.libraries;
create policy "libraries_update_own"
  on public.libraries for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "libraries_delete_own" on public.libraries;
create policy "libraries_delete_own"
  on public.libraries for delete
  to authenticated
  using (auth.uid() = user_id);

-- collections: owner full CRUD + public read when is_public = true
drop policy if exists "collections_select_own" on public.collections;
create policy "collections_select_own"
  on public.collections for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "collections_select_public" on public.collections;
create policy "collections_select_public"
  on public.collections for select
  to anon, authenticated
  using (is_public = true);

drop policy if exists "collections_insert_own" on public.collections;
create policy "collections_insert_own"
  on public.collections for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "collections_update_own" on public.collections;
create policy "collections_update_own"
  on public.collections for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "collections_delete_own" on public.collections;
create policy "collections_delete_own"
  on public.collections for delete
  to authenticated
  using (auth.uid() = user_id);

-- collection_libraries: owner must own both the collection and the library
drop policy if exists "collection_libraries_select_own" on public.collection_libraries;
create policy "collection_libraries_select_own"
  on public.collection_libraries for select
  to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_libraries.collection_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "collection_libraries_insert_own" on public.collection_libraries;
create policy "collection_libraries_insert_own"
  on public.collection_libraries for insert
  to authenticated
  with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_libraries.collection_id
        and c.user_id = auth.uid()
    )
    and exists (
      select 1 from public.libraries l
      where l.id = collection_libraries.library_id
        and l.user_id = auth.uid()
    )
  );

drop policy if exists "collection_libraries_delete_own" on public.collection_libraries;
create policy "collection_libraries_delete_own"
  on public.collection_libraries for delete
  to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_libraries.collection_id
        and c.user_id = auth.uid()
    )
  );

-- extension_tokens: strictly owner-only
drop policy if exists "extension_tokens_select_own" on public.extension_tokens;
create policy "extension_tokens_select_own"
  on public.extension_tokens for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "extension_tokens_insert_own" on public.extension_tokens;
create policy "extension_tokens_insert_own"
  on public.extension_tokens for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "extension_tokens_update_own" on public.extension_tokens;
create policy "extension_tokens_update_own"
  on public.extension_tokens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "extension_tokens_delete_own" on public.extension_tokens;
create policy "extension_tokens_delete_own"
  on public.extension_tokens for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. Safe Public Shelf Projection RPC (/u/:username/:slug)
--    Never exposes personal_note, user email, or enrichment_meta.
-- -----------------------------------------------------------------------------

create or replace function public.get_public_collection(
  p_username text,
  p_slug text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'username', p.username,
    'collection', jsonb_build_object(
      'id', c.id,
      'name', c.name,
      'slug', c.slug,
      'isPublic', true,
      'itemCount', coalesce(jsonb_array_length(items.libraries), 0),
      'createdAt', to_char(c.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    ),
    'libraries', coalesce(items.libraries, '[]'::jsonb)
  )
  into v_result
  from public.profiles p
  join public.collections c
    on c.user_id = p.id
   and c.slug = p_slug
   and c.is_public = true
  left join lateral (
    select jsonb_agg(
      jsonb_build_object(
        'id', l.id,
        'url', l.url,
        'domain', l.domain,
        'name', l.name,
        'screenshotUrl', l.screenshot_url,
        'pricing', l.pricing,
        'stack', l.stack,
        'categories', l.categories,
        'addedAt', to_char(cl.added_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      )
      order by cl.added_at desc
    ) as libraries
    from public.collection_libraries cl
    join public.libraries l on l.id = cl.library_id
    where cl.collection_id = c.id
  ) items on true
  where p.username = lower(trim(p_username))
  limit 1;

  return v_result;
end;
$$;

grant execute on function public.get_public_collection(text, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. Storage Bucket (`screenshots`) & Folder-Scoped Policies
--    Object path format: <user_id>/<library_id>.<png|jpg|webp>
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'screenshots',
  'screenshots',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "screenshots_public_read" on storage.objects;
create policy "screenshots_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'screenshots');

drop policy if exists "screenshots_authenticated_insert_own" on storage.objects;
create policy "screenshots_authenticated_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "screenshots_authenticated_update_own" on storage.objects;
create policy "screenshots_authenticated_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "screenshots_authenticated_delete_own" on storage.objects;
create policy "screenshots_authenticated_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
