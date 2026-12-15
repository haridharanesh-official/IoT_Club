create function public.lab_database_health()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.lab_database_health() from public;
grant execute on function public.lab_database_health() to anon;
