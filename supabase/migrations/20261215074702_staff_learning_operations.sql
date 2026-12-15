create function public.assign_lab_mentor(p_teacher uuid, p_registration_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  student uuid;
begin
  if not private.has_role(array['ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Administrator privileges required' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id=p_teacher and role='TEACHER')
  then raise exception 'Select an active faculty account' using errcode = '22023'; end if;
  select p.id into student from public.student_profiles s join public.profiles p on s.user_id=p.id
    where s.registration_id=btrim(p_registration_id) and p.role='STUDENT' and p.membership_status='APPROVED';
  if student is null then raise exception 'Student registration not found' using errcode = '22023'; end if;
  insert into public.teacher_assignments (teacher_id, student_id) values (p_teacher,student)
    on conflict do nothing;
end;
$$;
revoke all on function public.assign_lab_mentor(uuid,text) from public, anon;
grant execute on function public.assign_lab_mentor(uuid,text) to authenticated;

create function public.create_lab_attendance_session(p_title text, p_start timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  session_id uuid;
begin
  if not private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Faculty privileges required' using errcode = '42501'; end if;
  insert into public.attendance_sessions (title,starts_at,created_by)
    values (btrim(p_title),p_start,auth.uid()) returning id into session_id;
  return session_id;
end;
$$;
revoke all on function public.create_lab_attendance_session(text,timestamptz) from public, anon;
grant execute on function public.create_lab_attendance_session(text,timestamptz) to authenticated;

create function public.record_lab_attendance(p_session uuid, p_student uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
begin
  if not private.has_role(array['TEACHER','ADMIN','SUPER_ADMIN']::public.app_role[])
    or not exists (select 1 from public.attendance_sessions where id=p_session and created_by=actor)
    or not exists (select 1 from public.teacher_assignments where teacher_id=actor and student_id=p_student)
  then raise exception 'Session owner and mentoring assignment required' using errcode = '42501'; end if;
  insert into public.attendance_records(session_id, student_id, status, method, recorded_by)
    values (p_session,p_student,p_status,'MANUAL',actor)
    on conflict (session_id,student_id) do update set
      status=excluded.status,method='MANUAL',recorded_by=actor,recorded_at=now();
end;
$$;
revoke all on function public.record_lab_attendance(uuid,uuid,text) from public, anon;
grant execute on function public.record_lab_attendance(uuid,uuid,text) to authenticated;
