create function public.join_lab_event(p_event uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  event_record public.events;
begin
  if not exists (select 1 from public.profiles p where p.id=actor and p.role='STUDENT' and p.membership_status='APPROVED')
  then raise exception 'Approved student membership required' using errcode='42501'; end if;
  select * into event_record from public.events where id=p_event and published and starts_at>now() for update;
  if not found then raise exception 'Event registration is closed' using errcode='22023'; end if;
  if exists (select 1 from public.event_registrations where event_id=p_event and student_id=actor)
  then return; end if;
  if event_record.capacity is not null and
    (select count(*) from public.event_registrations where event_id=p_event) >= event_record.capacity
  then raise exception 'Event is full' using errcode='22023'; end if;
  insert into public.event_registrations(event_id,student_id) values(p_event,actor);
end;
$$;
revoke all on function public.join_lab_event(uuid) from public,anon;
grant execute on function public.join_lab_event(uuid) to authenticated;

create function public.publish_lab_event(p_title text,p_description text,p_venue text,p_start timestamptz,p_capacity integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare event_id uuid;
begin
  if not private.has_role(array['ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Administrator privileges required' using errcode='42501'; end if;
  if p_start is null or p_start<=now() or length(btrim(p_description))>2500
    or length(btrim(p_venue))>180 or p_capacity>10000
  then raise exception 'Invalid event details' using errcode='22023'; end if;
  insert into public.events(title,description,venue,starts_at,capacity,published,created_by)
    values(btrim(p_title),nullif(btrim(p_description),''),nullif(btrim(p_venue),''),p_start,p_capacity,true,auth.uid())
    returning id into event_id;
  return event_id;
end;
$$;
revoke all on function public.publish_lab_event(text,text,text,timestamptz,integer) from public,anon;
grant execute on function public.publish_lab_event(text,text,text,timestamptz,integer) to authenticated;
