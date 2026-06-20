-- 0003_promote_superadmin.sql
-- Promote the platform owner to superadmin. Idempotent and order-independent:
-- handles the case where the profile already exists (UPDATE) and where the auth
-- user exists without a profile yet (INSERT). New signups with this email are
-- auto-promoted by public.handle_new_user() (migration 0002).
--
-- Runs as the migration owner, so RLS is bypassed.

insert into public.profiles (id, email, role)
select u.id, u.email, 'superadmin'::public.platform_role
from auth.users u
where lower(u.email) = lower('rgcadavos@gmail.com')
on conflict (id) do update
  set role = 'superadmin'::public.platform_role,
      updated_at = now();
