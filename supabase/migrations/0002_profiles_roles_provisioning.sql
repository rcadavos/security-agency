-- 0002_profiles_roles_provisioning.sql
-- Adds a profiles table + platform roles (incl. superadmin), auto-provisions a
-- profile AND an agency for every new auth user at signup, and extends RLS so a
-- superadmin can operate across all tenants.

-- --------------------------------------------------------------- roles + profiles
create type platform_role as enum ('user', 'superadmin');

-- 1:1 mirror of auth.users for app-level identity + role.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role platform_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------------------------------------------------- superadmin predicate (helper)
-- SECURITY DEFINER so it can read profiles without being subject to profiles RLS
-- (prevents recursion when used inside other tables' policies). search_path is
-- emptied and names are schema-qualified to harden the elevated function.
-- auth.uid() reads the request JWT claim and is correct even inside a definer fn.
create or replace function public.is_superadmin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role::text = 'superadmin'
  );
$$;

revoke execute on function public.is_superadmin() from public;
grant execute on function public.is_superadmin() to authenticated;

-- ------------------------------------------------------------- profiles policies
-- A user sees their own profile; a superadmin sees all.
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_superadmin());

-- Only superadmins may modify profiles (i.e. assign roles). Normal users cannot
-- update their own row, which prevents self-escalation to superadmin.
create policy profiles_superadmin_write on public.profiles
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- =====================================================================
-- Extend tenant RLS: agency owner OR superadmin.
-- =====================================================================
drop policy if exists agency_owner_all on public.agencies;
create policy agency_access on public.agencies
  for all to authenticated
  using (owner_user_id = (select auth.uid())::text or public.is_superadmin())
  with check (owner_user_id = (select auth.uid())::text or public.is_superadmin());

-- Child tables: row's agency is owned by the user, OR caller is superadmin.
drop policy if exists guards_tenant on public.guards;
create policy guards_tenant on public.guards
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists credentials_tenant on public.credentials;
create policy credentials_tenant on public.credentials
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists clients_tenant on public.clients;
create policy clients_tenant on public.clients
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists posts_tenant on public.posts;
create policy posts_tenant on public.posts
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists ddo_tenant on public.duty_detail_orders;
create policy ddo_tenant on public.duty_detail_orders
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists duty_details_tenant on public.duty_details;
create policy duty_details_tenant on public.duty_details
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

drop policy if exists incidents_tenant on public.incidents;
create policy incidents_tenant on public.incidents
  for all to authenticated
  using (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin())
  with check (agency_id in (select id from public.agencies where owner_user_id = (select auth.uid())::text) or public.is_superadmin());

-- =====================================================================
-- Auto-provision profile + agency on signup.
-- =====================================================================
-- Fires on INSERT into auth.users (at signup, BEFORE email confirmation — that
-- only later flips confirmed_at, no re-insert). Runs under supabase_auth_admin
-- where auth.uid() is NULL, so SECURITY DEFINER (runs as owner, bypasses RLS) is
-- required. search_path='' + schema-qualified names harden the elevated fn.
-- The allowlist auto-promotes the platform owner regardless of signup order.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.platform_role := 'user';
begin
  if lower(coalesce(new.email, '')) = lower('rgcadavos@gmail.com') then
    v_role := 'superadmin';
  end if;

  -- Each provision is isolated so a failure NEVER aborts the auth.users insert
  -- (which would surface to users as "Database error saving new user"). The app
  -- layer (resolveAgency fallback + profiles default) self-heals anything skipped.
  begin
    insert into public.profiles (id, email, role)
    values (new.id, new.email, v_role)
    on conflict (id) do nothing;
  exception when others then
    raise warning 'handle_new_user: profiles insert failed for %: %', new.id, sqlerrm;
  end;

  begin
    insert into public.agencies (owner_user_id, name)
    values (new.id::text, 'My Security Agency')
    on conflict (owner_user_id) do nothing;
  exception when others then
    raise warning 'handle_new_user: agencies insert failed for %: %', new.id, sqlerrm;
  end;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- One-time backfill for users created before this migration.
-- (Runs as the migration owner, so RLS is bypassed.)
-- =====================================================================
insert into public.profiles (id, email)
select u.id, u.email
from auth.users u
on conflict (id) do nothing;

insert into public.agencies (owner_user_id, name)
select u.id::text, 'My Security Agency'
from auth.users u
on conflict (owner_user_id) do nothing;
