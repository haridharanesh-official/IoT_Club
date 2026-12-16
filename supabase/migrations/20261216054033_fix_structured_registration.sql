-- Structured applications capture experience in Self Assessment. Historical
-- applications without an assessment still require a description.
alter table public.membership_applications
  drop constraint experience_description_required,
  add constraint experience_description_required check (
    not previous_iot_experience
    or (self_assessment is not null and private.valid_lab_assessment(self_assessment))
    or nullif(btrim(experience_description), '') is not null
  );

create or replace function public.submit_lab_registration(
  student_name text, register_no text, department_name text, study_year integer, answers jsonb,
  consent_confirmed boolean
) returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  account_email text;
  reg_id text;
  expertise public.skill_level;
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
    or department_name is null or department_name not in ('Information Technology', 'Computer Science and Engineering', 'Electronics and Communication Engineering', 'Electrical and Electronics Engineering', 'Mechanical Engineering', 'Artificial Intelligence and Data Science', 'Cybersecurity')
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
    values (actor, reg_id, account_email, btrim(register_no), department_name, study_year)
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
