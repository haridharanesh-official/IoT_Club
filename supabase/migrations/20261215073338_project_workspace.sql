create function public.create_lab_project(p_title text, p_description text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  new_project uuid;
begin
  if not exists (select 1 from public.profiles p
    where p.id = actor and p.role = 'STUDENT' and p.membership_status = 'APPROVED')
  then raise exception 'Approved student membership required' using errcode = '42501'; end if;
  if nullif(btrim(p_title), '') is null or length(btrim(p_title)) > 180
      or length(btrim(p_description)) > 2000
  then raise exception 'Invalid project details' using errcode = '22023'; end if;

  insert into public.projects(title, description, owner_id)
  values (btrim(p_title), nullif(btrim(p_description), ''), actor)
  returning id into new_project;
  return new_project;
end;
$$;
revoke all on function public.create_lab_project(text,text) from public, anon;
grant execute on function public.create_lab_project(text,text) to authenticated;

create function public.add_lab_project_member(p_project_id uuid, p_registration_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  member uuid;
  project_owner uuid;
begin
  select project.owner_id into project_owner
  from public.projects project join public.profiles lead on lead.id = actor
  where project.id = p_project_id and project.status in ('PROPOSED','ACTIVE')
    and ((project.owner_id = actor and lead.role = 'STUDENT' and lead.membership_status = 'APPROVED')
         or (project.mentor_id = actor and lead.role in ('TEACHER','ADMIN','SUPER_ADMIN')));
  if not found then raise exception 'Project lead access required' using errcode = '42501'; end if;
  select p.id into member from public.profiles p join public.student_profiles s on s.user_id = p.id
    where s.registration_id = btrim(p_registration_id) and p.role = 'STUDENT' and p.membership_status = 'APPROVED';
  if member is null or member = project_owner then
    raise exception 'Enter the registration ID of an approved student who is not the project owner' using errcode = '22023';
  end if;
  insert into public.project_members(project_id,student_id) values(p_project_id,member)
    on conflict (project_id, student_id) do nothing;
end;
$$;
revoke all on function public.add_lab_project_member(uuid,text) from public, anon;
grant execute on function public.add_lab_project_member(uuid,text) to authenticated;

create function public.lab_project_team(p_project_id uuid)
returns table (full_name text, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.full_name, m.joined_at
  from public.project_members m join public.profiles p on p.id = m.student_id
  where m.project_id = p_project_id and exists (
    select 1 from public.projects project join public.profiles viewer on viewer.id = auth.uid()
    where project.id = p_project_id and (
      viewer.role in ('ADMIN','SUPER_ADMIN')
      or (viewer.role = 'TEACHER' and viewer.id = project.mentor_id)
      or (viewer.role = 'STUDENT' and viewer.membership_status = 'APPROVED'
        and (viewer.id = project.owner_id or private.is_project_member(project.id)))
    )
  )
  order by m.joined_at, p.full_name;
$$;
revoke all on function public.lab_project_team(uuid) from public, anon;
grant execute on function public.lab_project_team(uuid) to authenticated;
