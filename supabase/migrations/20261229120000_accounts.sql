-- Accounts: what sign-up and onboarding need.
--   profiles     the traveler's own details; they can edit them
--   companions   who they travel with; they can edit them
--   memberships  plan and role; they can only read them
--   consents     which terms they accepted and when; append-only

-- ---------------------------------------------------------------------------
-- Access is opt-in. Hosted projects may grant new tables to the API roles by
-- default, so remove that here to behave the same everywhere.
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

-- Helpers live here: this schema is not exposed through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.interest as enum (
  'food', 'culture', 'nature', 'nightlife', 'wellness',
  'adventure', 'shopping', 'history', 'art', 'beaches'
);
create type public.travel_style as enum ('solo', 'partner', 'family', 'friends');
create type public.companion_relation as enum ('partner', 'child', 'friend', 'family', 'colleague');
create type public.membership_plan as enum ('free', 'member', 'premium');
create type public.account_role as enum ('traveler', 'advisor', 'admin');
create type public.consent_document as enum ('terms', 'privacy');

-- ---------------------------------------------------------------------------
-- Tables. The email stays in auth.users and is not copied here.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '' check (char_length(first_name) <= 80),
  last_name text not null default '' check (char_length(last_name) <= 80),
  phone text check (char_length(phone) <= 32),
  home_airport text check (home_airport ~ '^[A-Z]{3}$'),
  travel_style public.travel_style,
  interests public.interest[] not null default '{}',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.companions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  relation public.companion_relation not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index companions_user_id_idx on public.companions (user_id);

create table public.memberships (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan public.membership_plan not null default 'free',
  role public.account_role not null default 'traveler',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document public.consent_document not null,
  version text not null check (char_length(version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  unique (user_id, document, version)
);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger companions_touch before update on public.companions
  for each row execute function private.touch_updated_at();
create trigger memberships_touch before update on public.memberships
  for each row execute function private.touch_updated_at();

-- Every new account gets its rows, whether it signs up by email or Google.
-- The metadata comes from the browser: use it for names and consent, never for plan or role.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  full_name text := btrim(coalesce(meta ->> 'full_name', meta ->> 'name', ''));
  first_name text := btrim(coalesce(meta ->> 'first_name', meta ->> 'given_name', split_part(full_name, ' ', 1)));
  last_name text := btrim(coalesce(
    meta ->> 'last_name',
    meta ->> 'family_name',
    case when position(' ' in full_name) > 0 then substr(full_name, position(' ' in full_name) + 1) end,
    ''
  ));
  terms_version text := left(nullif(btrim(meta ->> 'terms_version'), ''), 40);
begin
  insert into public.profiles (id, first_name, last_name)
  values (new.id, left(first_name, 80), left(last_name, 80));

  insert into public.memberships (user_id) values (new.id);

  if terms_version is not null then
    insert into public.consents (user_id, document, version)
    values (new.id, 'terms', terms_version), (new.id, 'privacy', terms_version);
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Permissions: which operations and columns
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.companions, public.memberships, public.consents
  from anon, authenticated;

grant select on public.profiles, public.companions, public.memberships, public.consents to authenticated;
grant update (first_name, last_name, phone, home_airport, travel_style, interests, onboarding_completed_at)
  on public.profiles to authenticated;
grant insert (name, relation), update (name, relation), delete on public.companions to authenticated;
grant insert (document, version) on public.consents to authenticated;

-- Server only, with the secret key.
grant select, insert, update, delete
  on public.profiles, public.companions, public.memberships, public.consents to service_role;

-- ---------------------------------------------------------------------------
-- Row level security: which rows
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.companions enable row level security;
alter table public.memberships enable row level security;
alter table public.consents enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Read own companions" on public.companions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own companions" on public.companions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own companions" on public.companions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Remove own companions" on public.companions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Read own membership" on public.memberships
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Read own consents" on public.consents
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Record own consent" on public.consents
  for insert to authenticated with check ((select auth.uid()) = user_id);
