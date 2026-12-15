create table public.lab_access_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at and ends_at <= starts_at + interval '1 day'),
  purpose text not null check (length(btrim(purpose)) between 1 and 500),
  status text not null default 'REQUESTED' check (status in ('REQUESTED','APPROVED','DECLINED','CANCELLED')),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index lab_access_student_idx on public.lab_access_requests (student_id, starts_at);
create unique index lab_access_active_slot_idx on public.lab_access_requests (student_id, starts_at, ends_at)
  where status in ('REQUESTED','APPROVED');

alter table public.lab_access_requests enable row level security;
grant select on public.lab_access_requests to authenticated;
create policy lab_access_requests_read on public.lab_access_requests for select to authenticated
  using (student_id=(select auth.uid()) or
    (select private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])));

create function public.request_lab_access(p_starts_at timestamptz,p_ends_at timestamptz,p_purpose text)
returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles where id=actor and role='STUDENT' and membership_status='APPROVED')
  then raise exception 'Approved student membership required' using errcode='42501'; end if;
  if p_starts_at is null or p_ends_at is null or p_starts_at<now() or p_ends_at<=p_starts_at
    or p_ends_at>p_starts_at+interval '1 day' or nullif(btrim(p_purpose),'') is null
  then raise exception 'Invalid visit request' using errcode='22023'; end if;
  insert into public.lab_access_requests(student_id,starts_at,ends_at,purpose)
    values(actor,p_starts_at,p_ends_at,btrim(p_purpose))
    on conflict (student_id,starts_at,ends_at) where status in ('REQUESTED','APPROVED') do nothing;
end;
$$;
revoke all on function public.request_lab_access(timestamptz,timestamptz,text) from public,anon;
grant execute on function public.request_lab_access(timestamptz,timestamptz,text) to authenticated;

create function public.review_lab_access(p_request uuid,p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  staff boolean := private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[]);
begin
  if p_status is null or p_status not in ('APPROVED','DECLINED','CANCELLED')
  then raise exception 'Invalid decision' using errcode='22023'; end if;
  update public.lab_access_requests a set status=p_status,decided_by=actor,decided_at=now()
    where a.id=p_request and (
      (p_status='CANCELLED' and a.status in ('REQUESTED','APPROVED') and (a.student_id=actor or staff))
      or (staff and p_status='DECLINED' and a.status='REQUESTED')
      or (staff and p_status='APPROVED' and a.status='REQUESTED' and a.starts_at>=now() and
        exists(select 1 from public.profiles p where p.id=a.student_id and p.role='STUDENT' and p.membership_status='APPROVED'))
    );
  if not found then raise exception 'Visit request cannot be changed' using errcode='42501'; end if;
end;
$$;
revoke all on function public.review_lab_access(uuid,text) from public,anon;
grant execute on function public.review_lab_access(uuid,text) to authenticated;
