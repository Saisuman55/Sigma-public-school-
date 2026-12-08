-- Fix infinite recursion in admin_users RLS policies
drop policy if exists "Admins can read admin_users" on public.admin_users;
drop policy if exists "Super admins can manage admin_users" on public.admin_users;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and au.is_active = true
      and au.role = 'SUPER_ADMIN'
  );
$$;

create policy "Admins can read own admin_users row"
  on public.admin_users
  for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "Super admins can insert admin_users"
  on public.admin_users
  for insert
  to authenticated
  with check (public.is_super_admin());

create policy "Super admins can update admin_users"
  on public.admin_users
  for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "Super admins can delete admin_users"
  on public.admin_users
  for delete
  to authenticated
  using (public.is_super_admin());
