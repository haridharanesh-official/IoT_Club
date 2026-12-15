create table public.lab_postings (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('CHALLENGE','OPPORTUNITY','ACHIEVEMENT')),
  title text not null check (length(btrim(title)) between 1 and 180),
  details text not null check (length(btrim(details)) between 1 and 2500),
  action_url text check (length(action_url) <= 1024 and action_url ~ '^https://[A-Za-z0-9.-]+(/[[:graph:]]*)?$'),
  closes_on date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.lab_postings enable row level security;
revoke all on public.lab_postings from anon, authenticated;
grant select (id,category,title,details,action_url,closes_on,created_at) on public.lab_postings to authenticated, anon;
create policy lab_postings_read on public.lab_postings for select to anon,authenticated
  using (category in ('CHALLENGE','ACHIEVEMENT') or (select auth.uid()) is not null);

create function public.publish_lab_posting(p_category text,p_title text,p_details text,p_url text,p_close date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare posting uuid;
begin
  if not private.has_role(array['ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Administrator privileges required' using errcode = '42501'; end if;
  insert into public.lab_postings(category,title,details,action_url,closes_on,created_by)
    values(p_category,btrim(p_title),btrim(p_details),nullif(btrim(p_url),''),p_close,auth.uid())
    returning id into posting;
  return posting;
end;
$$;
revoke all on function public.publish_lab_posting(text,text,text,text,date) from public,anon;
grant execute on function public.publish_lab_posting(text,text,text,text,date) to authenticated;
