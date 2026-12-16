create function private.normalize_lab_department(department_name text)
returns text language plpgsql immutable strict set search_path = '' as $$
declare
  cleaned text := btrim(regexp_replace(department_name, '[[:space:]]+', ' ', 'g'));
begin
  if cleaned = '' or char_length(cleaned) > 120 or cleaned ~ '[[:cntrl:]]' then
    return null;
  end if;
  return case lower(cleaned)
    when 'ag' then 'Agricultural Engineering'
    when 'ai & ds' then 'Artificial Intelligence and Data Science'
    when 'aids' then 'Artificial Intelligence and Data Science'
    when 'ai ds' then 'Artificial Intelligence and Data Science'
    when 'ai and ds' then 'Artificial Intelligence and Data Science'
    when 'ai & ml' then 'Artificial Intelligence and Machine Learning'
    when 'aiml' then 'Artificial Intelligence and Machine Learning'
    when 'ai ml' then 'Artificial Intelligence and Machine Learning'
    when 'ai and ml' then 'Artificial Intelligence and Machine Learning'
    when 'bme' then 'Biomedical Engineering'
    when 'bt' then 'Biotechnology'
    when 'civil' then 'Civil Engineering'
    when 'cse' then 'Computer Science and Engineering'
    when 'cse cyber security' then 'Computer Science and Engineering – Cyber Security'
    when 'cse cybersecurity' then 'Computer Science and Engineering – Cyber Security'
    when 'cyber security' then 'Computer Science and Engineering – Cyber Security'
    when 'cybersecurity' then 'Computer Science and Engineering – Cyber Security'
    when 'eee' then 'Electrical and Electronics Engineering'
    when 'ece' then 'Electronics and Communication Engineering'
    when 'vlsi' then 'Electronics Engineering – VLSI Design and Technology'
    when 'ft' then 'Food Technology'
    when 'it' then 'Information Technology'
    when 'mech' then 'Mechanical Engineering'
    else cleaned
  end;
end;
$$;

revoke all on function private.normalize_lab_department(text) from public, anon, authenticated;

create or replace function public.submit_lab_registration(
  student_name text, register_no text, department_name text, study_year integer, answers jsonb,
  consent_confirmed boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  account_email text;
  reg_id text;
  expertise public.skill_level;
  normalized_department text := private.normalize_lab_department(department_name);
  sequence_number text;
begin
  select u.email into account_email from auth.users u
    where u.id = actor and u.email_confirmed_at is not null
      and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google');
  if account_email is null then raise exception 'Google sign-in required' using errcode = '28000'; end if;
  insert into public.profiles (id, email)
    values (actor, account_email) on conflict (id) do nothing;
  perform 1 from public.profiles where id = actor and role = 'STUDENT' for update;
  if not found then raise exception 'Student registration is unavailable for this account' using errcode = '42501'; end if;
  select registration_id into reg_id from public.membership_applications where user_id = actor;
  if found then return reg_id; end if;
  if not exists (select 1 from public.profiles where id = actor and membership_status = 'PENDING') then
    raise exception 'Student registration is unavailable for this membership status' using errcode = '42501';
  end if;

  if consent_confirmed is distinct from true then
    raise exception 'Registration consent required' using errcode = '22023';
  end if;
  if nullif(btrim(student_name), '') is null or char_length(btrim(student_name)) > 160
    or register_no is null or btrim(register_no) !~ '^[A-Za-z0-9][A-Za-z0-9 /-]{0,39}$'
    or normalized_department is null
    or study_year is null or study_year not between 1 and 4
    or not private.valid_lab_assessment(answers)
  then raise exception 'Invalid registration choices' using errcode = '22023'; end if;

  select registration_id into reg_id from public.student_profiles where user_id = actor;
  if reg_id is null then
    sequence_number := nextval('public.registration_number_seq')::text;
    reg_id := 'IOT-' || extract(year from current_date)::text || '-'
      || lpad(sequence_number, greatest(5, length(sequence_number)), '0');
  end if;
  expertise := case answers->>'knowledge' when 'Advanced' then 'ADVANCED'
    when 'Intermediate' then 'INTERMEDIATE' else 'BEGINNER' end;
  update public.profiles set full_name = btrim(student_name) where id = actor;
  insert into public.student_profiles
    (user_id, registration_id, college_email, register_number, department, year_of_study)
    values (actor, reg_id, account_email, btrim(register_no), normalized_department, study_year)
    on conflict (user_id) do update set
      registration_id = excluded.registration_id,
      college_email = excluded.college_email,
      register_number = excluded.register_number,
      department = excluded.department,
      year_of_study = excluded.year_of_study;
  insert into public.membership_applications
    (user_id, registration_id, skill_level, previous_iot_experience, self_assessment,
      consented_accuracy_at, consented_rules_at, consented_data_use_at)
    values (actor, reg_id, expertise, answers->>'experience' <> 'No experience', answers,
      now(), now(), now());
  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, new_data)
    values (actor, 'membership_application_submitted', 'membership_application', actor,
      jsonb_build_object('registration_id', reg_id, 'status', 'PENDING'));
  return reg_id;
end
$$;

-- Keep the existing eight-argument function available to clients deployed before
-- department editing. It validates the caller and saves the other profile fields.
create function public.update_student_personal_settings(
  p_full_name text, p_mobile_number text, p_picture_url text,
  p_degree text, p_semester integer, p_section text, p_batch text,
  p_show_notifications boolean, p_department text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  normalized_department text := private.normalize_lab_department(p_department);
begin
  perform public.update_student_personal_settings(
    p_full_name, p_mobile_number, p_picture_url, p_degree, p_semester,
    p_section, p_batch, p_show_notifications
  );
  if p_department is null then return; end if;
  if normalized_department is null then
    raise exception 'Invalid department name' using errcode = '22023';
  end if;
  update public.student_profiles set department = normalized_department
    where user_id = auth.uid() and department is distinct from normalized_department;
end;
$$;

revoke all on function public.update_student_personal_settings(text,text,text,text,integer,text,text,boolean,text)
  from public, anon;
grant execute on function public.update_student_personal_settings(text,text,text,text,integer,text,text,boolean,text)
  to authenticated;

create trigger on_synced_department_changed after update of department on public.student_profiles
for each row when (old.department is distinct from new.department)
execute function private.queue_member_profile_sync();
