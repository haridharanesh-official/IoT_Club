-- Make register_number optional in the database registration RPC.
-- If register_number is empty or null, allow it and insert NULL so that the
-- unique normalized index student_profiles_register_number_normalized_idx is not violated.

do $$
declare
  function_definition text;
  updated_definition text;
begin
  select pg_get_functiondef(
    'public.submit_membership_application_legacy_dual_email(jsonb)'::regprocedure
  ) into function_definition;

  -- 1. Remove the mandatory check for register_number, while keeping length <= 40 validation when provided
  updated_definition := replace(
    function_definition,
    E'    or nullif(trim(payload->>\'register_number\'), \'\') is null\n    or length(payload->>\'register_number\') > 40\n',
    E'    or (nullif(trim(payload->>\'register_number\'), \'\') is not null and length(trim(payload->>\'register_number\')) > 40)\n'
  );

  -- 2. Store empty register_number as NULL in student_profiles
  updated_definition := replace(
    updated_definition,
    E'actor_email, trim(payload->>\'register_number\'), trim(payload->>\'department\'),',
    E'actor_email, nullif(trim(payload->>\'register_number\'), \'\'), trim(payload->>\'department\'),'
  );

  if updated_definition = function_definition then
    raise exception 'legacy registration function did not contain the expected register_number contract';
  end if;

  execute updated_definition;
end;
$$;
