alter table public.membership_applications add column self_assessment jsonb;
create index membership_applications_assessment_idx
  on public.membership_applications using gin (self_assessment jsonb_path_ops);

create function private.valid_lab_assessment(answers jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  allowed constant jsonb := '{"knowledge":["Complete beginner","Basic knowledge","Intermediate","Advanced"],"experience":["No experience","Self-learning","Workshops and training","Hands-on development","Internship or industry experience"],"interests":["IoT","Embedded Systems","Robotics and Automation","AI and Machine Learning","Electronics and Hardware","Web Development","App Development","Cloud Computing","Networking and Cybersecurity","PCB Design","Research and Innovation","UI/UX Design"],"skills":["C","C++","Python","Java","JavaScript","HTML and CSS","Arduino","ESP32 / ESP8266","Raspberry Pi","Sensors and Actuators","Git and GitHub","Linux","SQL","None yet"],"projects":["No previous projects","Academic projects","Personal projects","Hackathons","Real-world projects"],"objectives":["Learn new technologies","Build real-world projects","Participate in competitions","Research and development","Product development","Team collaboration","Leadership and mentorship"]}';
  category text;
  choices jsonb;
  response jsonb;
begin
  if jsonb_typeof(answers) is distinct from 'object' then return false; end if;
  if (select count(*) from jsonb_object_keys(answers)) <> 6 then return false; end if;
  for category, choices in select key, value from jsonb_each(allowed) loop
    response := answers -> category;
    if response is null then return false; end if;
    if category in ('interests', 'skills', 'objectives') then
      if jsonb_typeof(response) <> 'array' then return false; end if;
      if jsonb_array_length(response) = 0 or not choices @> response
        or (select count(distinct value) from jsonb_array_elements(response)) <> jsonb_array_length(response)
        or (category = 'skills' and response ? 'None yet' and jsonb_array_length(response) > 1)
      then return false; end if;
    elsif jsonb_typeof(response) <> 'string' or not choices @> jsonb_build_array(response) then
      return false;
    end if;
  end loop;
  return true;
end
$$;

alter table public.membership_applications add constraint valid_lab_self_assessment
  check (self_assessment is null or private.valid_lab_assessment(self_assessment));

create function public.submit_lab_registration(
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
  perform 1 from public.profiles where id = actor and role = 'STUDENT' and membership_status = 'PENDING' for update;
  if not found then raise exception 'Registration is unavailable'; end if;
  select registration_id into reg_id from public.membership_applications where user_id = actor;
  if found then return reg_id; end if;

  if consent_confirmed is distinct from true then
    raise exception 'Registration consent required' using errcode = '22023';
  end if;
  if nullif(btrim(student_name), '') is null or char_length(btrim(student_name)) > 160
    or register_no is null or btrim(register_no) !~ '^[A-Za-z0-9][A-Za-z0-9 /-]{0,39}$'
    or department_name is null or department_name not in ('Information Technology', 'Computer Science and Engineering', 'Electronics and Communication Engineering', 'Electrical and Electronics Engineering', 'Mechanical Engineering', 'Artificial Intelligence and Data Science', 'Cybersecurity')
    or study_year is null or study_year not between 1 and 4
    or not private.valid_lab_assessment(answers)
  then raise exception 'Invalid registration choices' using errcode = '22023'; end if;

  sequence_number := nextval('public.registration_number_seq')::text;
  reg_id := 'IOT-' || extract(year from current_date)::text || '-'
    || lpad(sequence_number, greatest(5, length(sequence_number)), '0');
  expertise := case answers->>'knowledge' when 'Advanced' then 'ADVANCED'
    when 'Intermediate' then 'INTERMEDIATE' else 'BEGINNER' end;
  update public.profiles set full_name = btrim(student_name) where id = actor;
  insert into public.student_profiles
    (user_id, registration_id, college_email, register_number, department, year_of_study)
    values (actor, reg_id, account_email, btrim(register_no), department_name, study_year);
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
revoke all on function public.submit_lab_registration(text,text,text,integer,jsonb,boolean) from public, anon;
grant execute on function public.submit_lab_registration(text,text,text,integer,jsonb,boolean) to authenticated;

create function public.update_lab_assessment(answers jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.valid_lab_assessment(answers) then
    raise exception 'Invalid self-assessment choices' using errcode = '22023';
  end if;
  update public.membership_applications a set self_assessment = answers
    where a.user_id = auth.uid() and a.status = 'APPROVED'
      and exists (select 1 from public.profiles p where p.id = a.user_id and p.role = 'STUDENT'
        and p.membership_status = 'APPROVED');
  if not found then raise exception 'Approved membership required' using errcode = '42501'; end if;
end
$$;
revoke all on function public.update_lab_assessment(jsonb) from public, anon;
grant execute on function public.update_lab_assessment(jsonb) to authenticated;

create function public.faculty_lab_assessments()
returns table (registration_id text, full_name text, self_assessment jsonb)
language sql stable security definer set search_path = '' as $$
  select a.registration_id, p.full_name, a.self_assessment
  from public.membership_applications a join public.profiles p on p.id = a.user_id
  where a.status = 'APPROVED' and a.self_assessment is not null
    and exists (select 1 from public.profiles staff where staff.id = auth.uid()
      and staff.role in ('TEACHER', 'ADMIN', 'SUPER_ADMIN'))
  order by a.submitted_at desc
  limit 100;
$$;
revoke all on function public.faculty_lab_assessments() from public, anon;
grant execute on function public.faculty_lab_assessments() to authenticated;
