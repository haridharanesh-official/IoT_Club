alter table public.student_profiles
  add column profile_picture_url text,
  add column show_dashboard_notifications boolean not null default true;

create function public.update_student_personal_settings(
  p_full_name text, p_mobile_number text, p_picture_url text,
  p_degree text, p_semester integer, p_section text, p_batch text,
  p_show_notifications boolean
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  mobile text := nullif(btrim(p_mobile_number), '');
  picture text := nullif(btrim(p_picture_url), '');
begin
  if not exists (select 1 from public.profiles
    where id = actor and role = 'STUDENT' and membership_status = 'APPROVED')
  then raise exception 'Approved student membership required' using errcode = '42501'; end if;

  if nullif(btrim(p_full_name), '') is null or length(btrim(p_full_name)) > 160
    or (mobile is not null and mobile !~ '^[0-9+() -]{7,20}$')
    or (picture is not null and (length(picture) > 1024
      or picture !~ '^https://[A-Za-z0-9.-]+(/[[:graph:]]*)?$'))
    or length(btrim(p_degree)) > 120 or length(btrim(p_section)) > 40
    or length(btrim(p_batch)) > 30 or p_semester not between 1 and 12
    or p_show_notifications is null
  then raise exception 'Invalid personal settings' using errcode = '22023'; end if;

  update public.student_profiles set
    mobile_number = mobile,
    profile_picture_url = picture,
    degree_programme = nullif(btrim(p_degree), ''),
    semester = p_semester,
    section = nullif(btrim(p_section), ''),
    batch = nullif(btrim(p_batch), ''),
    show_dashboard_notifications = p_show_notifications
  where user_id = actor;
  if not found then raise exception 'Student profile is unavailable' using errcode = 'P0002'; end if;

  update public.profiles set full_name = btrim(p_full_name)
    where id = actor and full_name is distinct from btrim(p_full_name);
end;
$$;

revoke all on function public.update_student_personal_settings(text,text,text,text,integer,text,text,boolean) from public, anon;
grant execute on function public.update_student_personal_settings(text,text,text,text,integer,text,text,boolean) to authenticated;

create function private.queue_member_profile_sync()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.membership_applications set updated_at = now()
    where user_id = case when tg_table_name = 'profiles' then
      (to_jsonb(new)->>'id')::uuid else (to_jsonb(new)->>'user_id')::uuid end;
  return new;
end;
$$;

revoke all on function private.queue_member_profile_sync() from public, anon, authenticated;

create trigger on_synced_name_changed after update of full_name on public.profiles
for each row when (old.full_name is distinct from new.full_name)
execute function private.queue_member_profile_sync();

create trigger on_synced_student_details_changed after update on public.student_profiles
for each row when (
  (old.mobile_number, old.degree_programme, old.semester, old.section, old.batch,
    old.github_url, old.linkedin_url, old.portfolio_url)
  is distinct from
  (new.mobile_number, new.degree_programme, new.semester, new.section, new.batch,
    new.github_url, new.linkedin_url, new.portfolio_url)
)
execute function private.queue_member_profile_sync();
