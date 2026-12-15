create table public.lab_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  assignee_id uuid not null references public.profiles(id),
  title text not null check (length(btrim(title)) between 1 and 180),
  status text not null default 'OPEN' check (status in ('OPEN','IN_PROGRESS','DONE')),
  due_on date,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index lab_project_tasks_project_idx on public.lab_project_tasks (project_id);
alter table public.lab_project_tasks enable row level security;
grant select on public.lab_project_tasks to authenticated;
create policy lab_project_tasks_read on public.lab_project_tasks for select to authenticated
  using ((select private.is_active_member()) and (exists (
    select 1 from public.projects p where p.id=project_id
  )));

create function public.assign_lab_project_task(p_project uuid,p_registration text,p_title text,p_due date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  task uuid;
  student uuid;
begin
  if not private.is_active_member() or not private.is_project_lead(p_project)
    or not exists(select 1 from public.projects where id=p_project and status in ('ACTIVE','PROPOSED'))
  then raise exception 'Project lead access required' using errcode = '42501'; end if;
  select s.user_id into student from public.student_profiles s
    join public.profiles p on p.id=s.user_id and p.role='STUDENT' and p.membership_status='APPROVED'
    join public.projects project on project.id=p_project
    where s.registration_id=btrim(p_registration) and
      (project.owner_id=s.user_id or exists(select 1 from public.project_members m where m.project_id=p_project and m.student_id=s.user_id));
  if student is null then raise exception 'Assign a member of this project' using errcode = '22023'; end if;
  insert into public.lab_project_tasks(project_id,assignee_id,title,due_on,created_by)
    values (p_project,student,btrim(p_title),p_due,actor) returning id into task;
  insert into public.notifications(user_id,title,message,type)
    values(student,'Project task assigned',btrim(p_title),'ACTION');
  return task;
end;
$$;
revoke all on function public.assign_lab_project_task(uuid,text,text,date) from public,anon;
grant execute on function public.assign_lab_project_task(uuid,text,text,date) to authenticated;

create function public.set_lab_project_task_status(p_task uuid,p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid();
begin
  if p_status is null or p_status not in ('OPEN','IN_PROGRESS','DONE') then
    raise exception 'Invalid task status' using errcode = '22023';
  end if;
  update public.lab_project_tasks t set status=p_status
    where t.id=p_task and private.is_active_member() and
      (t.assignee_id=actor or private.is_project_lead(t.project_id))
      and exists(select 1 from public.projects p where p.id=t.project_id and p.status in ('ACTIVE','PROPOSED'));
  if not found then raise exception 'Task is unavailable' using errcode = '42501'; end if;
end;
$$;
revoke all on function public.set_lab_project_task_status(uuid,text) from public,anon;
grant execute on function public.set_lab_project_task_status(uuid,text) to authenticated;
