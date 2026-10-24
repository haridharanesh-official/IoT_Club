-- Targeted repair for the live function exported on 2026-10-06.
-- Uses the confirmed auth.users email already loaded into actor_email.
-- Preserves the function signature, permissions, and other validation.
-- Stops without changing anything if the expected code is not present.
DO $repair$
DECLARE
  definition text;
  old_college text := 'college_email_value := nullif(lower(trim(payload->>''college_email'')), '''');';
  old_personal text := 'personal_email_value := nullif(lower(trim(payload->>''personal_email'')), '''');';
BEGIN
  SELECT pg_get_functiondef(
    'public.submit_membership_application(jsonb)'::regprocedure
  ) INTO definition;

  IF strpos(definition, old_college) = 0
     OR strpos(definition, old_personal) = 0 THEN
    RAISE EXCEPTION 'Function differs from the exported version or is already repaired. No changes made.';
  END IF;

  definition := replace(definition, old_college,
    'college_email_value := nullif(lower(trim(actor_email)), '''');');
  definition := replace(definition, old_personal,
    'personal_email_value := nullif(lower(trim(actor_email)), '''');');

  EXECUTE definition;
END;
$repair$;
