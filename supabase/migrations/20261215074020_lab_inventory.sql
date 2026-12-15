create table public.lab_inventory_assets (
  asset_code text primary key check (asset_code ~ '^[A-Za-z0-9_-]{1,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  description text check (char_length(description) <= 1000),
  in_service boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.lab_equipment_requests (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null references public.lab_inventory_assets(asset_code),
  student_id uuid not null references public.profiles(id),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  purpose text not null check (char_length(btrim(purpose)) between 1 and 500),
  status text not null default 'REQUESTED'
    check (status in ('REQUESTED','BOOKED','CHECKED_OUT','RETURNED','DECLINED','CANCELLED')),
  created_at timestamptz not null default now(),
  handled_by uuid references public.profiles(id),
  handled_at timestamptz
);
create index lab_equipment_asset_requests_idx on public.lab_equipment_requests(asset_code, status);
create index lab_equipment_student_requests_idx on public.lab_equipment_requests(student_id);

alter table public.lab_inventory_assets enable row level security;
alter table public.lab_equipment_requests enable row level security;
grant select on public.lab_inventory_assets, public.lab_equipment_requests to authenticated;
create policy lab_assets_visible on public.lab_inventory_assets for select to authenticated
  using ((select private.is_active_member()) or (select private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])));
create policy lab_requests_visible on public.lab_equipment_requests for select to authenticated
  using (student_id = (select auth.uid()) or (select private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])));

create function public.register_lab_asset(p_code text, p_name text, p_description text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role(array['ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Administrator privileges required' using errcode = '42501'; end if;
  insert into public.lab_inventory_assets(asset_code,name,description)
    values (upper(btrim(p_code)),btrim(p_name),nullif(btrim(p_description),''));
end;
$$;
revoke all on function public.register_lab_asset(text,text,text) from public, anon;
grant execute on function public.register_lab_asset(text,text,text) to authenticated;

create function public.request_lab_equipment(p_asset text, p_start date, p_end date, p_purpose text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  request_id uuid;
begin
  if not exists (select 1 from public.profiles p where p.id = actor and p.role = 'STUDENT' and p.membership_status = 'APPROVED')
  then raise exception 'Approved student membership required' using errcode = '42501'; end if;
  if p_start is null or p_end is null or p_start < (now() at time zone 'Asia/Kolkata')::date
     or p_end < p_start or p_end - p_start > 29
  then raise exception 'Invalid equipment booking dates' using errcode = '22023'; end if;
  perform 1 from public.lab_inventory_assets where asset_code = p_asset and in_service for update;
  if not found then raise exception 'Asset is unavailable'; end if;
  select id into request_id from public.lab_equipment_requests
    where asset_code = p_asset and student_id = actor and starts_on = p_start and ends_on = p_end
      and status in ('REQUESTED','BOOKED','CHECKED_OUT') limit 1;
  if found then return request_id; end if;
  insert into public.lab_equipment_requests(asset_code,student_id,starts_on,ends_on,purpose)
    values(p_asset,actor,p_start,p_end,btrim(p_purpose)) returning id into request_id;
  return request_id;
end;
$$;
revoke all on function public.request_lab_equipment(text,date,date,text) from public, anon;
grant execute on function public.request_lab_equipment(text,date,date,text) to authenticated;

create function public.transition_lab_equipment(p_request uuid, p_next text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  booking public.lab_equipment_requests;
  asset public.lab_inventory_assets;
begin
  if not private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Faculty or administrator privileges required' using errcode = '42501'; end if;
  select * into booking from public.lab_equipment_requests where id = p_request;
  if not found then raise exception 'Equipment request not found'; end if;
  select * into strict asset from public.lab_inventory_assets where asset_code = booking.asset_code for update;
  select * into strict booking from public.lab_equipment_requests where id = p_request for update;

  if p_next is null or not (
    (booking.status = 'REQUESTED' and p_next in ('BOOKED','DECLINED'))
    or (booking.status = 'BOOKED' and p_next in ('CHECKED_OUT','CANCELLED'))
    or (booking.status = 'CHECKED_OUT' and p_next = 'RETURNED')
  ) then raise exception 'Invalid equipment request transition' using errcode = '22023'; end if;

  if p_next in ('BOOKED','CHECKED_OUT') and not asset.in_service
  then raise exception 'Asset is out of service' using errcode = '22023'; end if;
  if p_next = 'BOOKED' and exists (
    select 1 from public.lab_equipment_requests r where r.asset_code = booking.asset_code and r.id <> booking.id
      and r.status in ('BOOKED','CHECKED_OUT') and r.starts_on <= booking.ends_on and booking.starts_on <= r.ends_on
  ) then raise exception 'A booking already covers these dates' using errcode = '23505'; end if;
  if p_next = 'CHECKED_OUT' and (
    (now() at time zone 'Asia/Kolkata')::date not between booking.starts_on and booking.ends_on
    or exists (select 1 from public.lab_equipment_requests r where r.asset_code = booking.asset_code and r.status = 'CHECKED_OUT')
  ) then raise exception 'Equipment is unavailable for checkout today' using errcode = '22023'; end if;

  update public.lab_equipment_requests set status = p_next, handled_by = actor, handled_at = now() where id = p_request;
end;
$$;
revoke all on function public.transition_lab_equipment(uuid,text) from public, anon;
grant execute on function public.transition_lab_equipment(uuid,text) to authenticated;
