-- BlinkDrop Supabase Database & Storage Setup
-- Run inside the Supabase SQL Editor before deploying.

create table if not exists public.short_urls (
  id bigint generated always as identity primary key,
  short_id text not null unique,
  original_url text not null,
  created_at timestamptz not null default now(),
  constraint short_id_format check (short_id ~ '^[A-Za-z0-9_-]{4,16}$'),
  constraint original_url_scheme check (original_url ~ '^https?://')
);

create index if not exists short_urls_created_at_idx on public.short_urls (created_at desc);

alter table public.short_urls enable row level security;

-- Allow resolving short links publicly
drop policy if exists "Allow public read of short links" on public.short_urls;
create policy "Allow public read of short links"
  on public.short_urls
  for select
  to anon, authenticated
  using (true);

-- Allow creating short links (or restrict to service_role when SUPABASE_SERVICE_ROLE_KEY is configured)
drop policy if exists "Allow public insert of short links" on public.short_urls;
create policy "Allow public insert of short links"
  on public.short_urls
  for insert
  to anon, authenticated
  with check (char_length(original_url) <= 2048);

-- Storage bucket for uploaded blobs / encrypted packages
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', true, 52428800)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

drop policy if exists "Public read access for files bucket" on storage.objects;
create policy "Public read access for files bucket"
  on storage.objects
  for select
  to public
  using (bucket_id = 'files');

drop policy if exists "Scoped anonymous upload to files bucket" on storage.objects;
create policy "Scoped anonymous upload to files bucket"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'files'
    and (storage.foldername(name))[1] = 'public'
  );
