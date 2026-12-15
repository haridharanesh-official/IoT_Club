-- Apply these permissions in environments where the view predates the
-- server-only projection. Preserve the view so dependent queries stay intact.
alter view public.public_member_profiles set (security_invoker = true);
revoke all on public.public_member_profiles from public, anon, authenticated;
grant select on public.public_member_profiles to service_role;
