create or replace function private.claim_lab_sheet_jobs(p_limit integer, p_stale integer, p_entity uuid, p_force boolean)
returns setof public.sheet_sync_logs language sql security invoker set search_path = '' as $$
  with eligible as (
    select id from public.sheet_sync_logs
    where entity_type = 'MEMBERSHIP_APPLICATION'
      and exists (select 1 from public.membership_applications a where a.id = entity_id)
      and (p_entity is null or entity_id = p_entity)
      and (
        sync_status = 'PENDING'
        or (sync_status = 'FAILED' and (p_force or last_attempt_at is null
          or last_attempt_at <= now() - make_interval(secs => least(3600, 30 * (1 << least(attempt_count, 7))))))
        or (sync_status = 'SYNCING' and (last_attempt_at is null
          or last_attempt_at <= now() - make_interval(mins => greatest(5, p_stale))))
        or (p_force and sync_status = 'SYNCED')
      )
    order by updated_at, id
    limit greatest(1, least(50, p_limit))
    for update skip locked
  )
  update public.sheet_sync_logs s set
    sync_status = 'SYNCING', last_attempt_at = clock_timestamp(),
    attempt_count = s.attempt_count + 1, claimed_revision = s.revision
  from eligible where s.id = eligible.id returning s.*;
$$;
