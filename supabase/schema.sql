-- BlinkDrop backward-compatible Supabase migration. Run in SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.short_urls (
  id uuid primary key default gen_random_uuid(),
  short_id text not null unique,
  original_url text not null,
  created_at timestamptz not null default now(),
  constraint short_id_format check (short_id ~ '^[A-Za-z0-9_-]{4,16}$'),
  constraint original_url_scheme check (original_url ~ '^https?://')
);
alter table public.short_urls add column if not exists expires_at timestamptz;
alter table public.short_urls add column if not exists max_opens int;
alter table public.short_urls add column if not exists open_count int not null default 0;
alter table public.short_urls add column if not exists storage_path text;
alter table public.short_urls add column if not exists storage_provider text not null default 'supabase';
alter table public.short_urls add column if not exists delete_token_hash text;
alter table public.short_urls add column if not exists pickup_code text;
alter table public.short_urls add column if not exists access_mode text not null default 'e2ee_fragment';
alter table public.short_urls add column if not exists allowed_emails text[];
alter table public.short_urls add column if not exists wrapped_key_or_policy jsonb;
alter table public.short_urls add column if not exists revoked_at timestamptz;
create unique index if not exists short_urls_pickup_code_idx on public.short_urls(pickup_code) where pickup_code is not null;
create index if not exists short_urls_expiry_idx on public.short_urls(expires_at) where expires_at is not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'short_urls_access_mode_check') then
    alter table public.short_urls add constraint short_urls_access_mode_check check (access_mode in ('e2ee_fragment','e2ee_passphrase','passkey','invite_only','public'));
  end if;
end $$;
create table if not exists public.drop_passkeys (
  id uuid primary key default gen_random_uuid(), drop_id text not null,
  credential_id text not null unique, public_key text not null, counter int not null default 0,
  rp_id text not null, transports text[], created_at timestamptz not null default now()
);
create table if not exists public.drop_invites (
  id uuid primary key default gen_random_uuid(), drop_id text not null,
  email text not null, invited_at timestamptz not null default now(), opened_at timestamptz, unique(drop_id,email)
);
create table if not exists public.access_challenges (
  id uuid primary key default gen_random_uuid(), drop_id text not null,
  kind text not null, challenge_hash text not null, email text, expires_at timestamptz not null,
  consumed boolean not null default false, created_at timestamptz not null default now()
);
alter table public.short_urls enable row level security;
alter table public.drop_passkeys enable row level security;
alter table public.drop_invites enable row level security;
alter table public.access_challenges enable row level security;
-- Server routes use the service role. Do not add anonymous policies to gated metadata.
drop policy if exists "Public short link resolution" on public.short_urls;
create policy "Public short link resolution" on public.short_urls for select to anon, authenticated using (access_mode in ('e2ee_fragment','e2ee_passphrase','public'));
insert into storage.buckets (id,name,public,file_size_limit) values ('files','files',false,52428800)
on conflict (id) do update set file_size_limit=excluded.file_size_limit;
-- All object reads/writes are mediated by the service role and short-lived signed URLs.
