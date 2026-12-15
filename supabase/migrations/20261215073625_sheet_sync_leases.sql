alter table public.sheet_sync_logs
  add column revision bigint not null default 0,
  add column claimed_revision bigint;

create or replace function private.queue_membership_application_sync()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.sheet_sync_logs (entity_type,entity_id,operation,sync_status)
    values ('MEMBERSHIP_APPLICATION',new.id,'UPSERT','PENDING')
  on conflict (entity_type,entity_id) do update set
    revision = sheet_sync_logs.revision + 1,
    sync_status = case when sheet_sync_logs.sync_status = 'SYNCING' then 'SYNCING' else 'PENDING' end;
  return new;
end;
$$;

create function private.claim_lab_sheet_jobs(p_limit integer, p_stale integer, p_entity uuid, p_force boolean)
returns setof public.sheet_sync_logs language sql security invoker set search_path = '' as $$
  with eligible as (
    select id from public.sheet_sync_logs
    where (p_entity is null or entity_id = p_entity)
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
revoke all on function private.claim_lab_sheet_jobs(integer,integer,uuid,boolean) from public, anon, authenticated;

create or replace function public.claim_sheet_sync_jobs(batch_size integer default 10, stale_minutes integer default 5)
returns setof public.sheet_sync_logs language sql security definer set search_path = '' as $$
  select * from private.claim_lab_sheet_jobs(batch_size, stale_minutes, null, false);
$$;
revoke all on function public.claim_sheet_sync_jobs(integer,integer) from public, anon, authenticated;
grant execute on function public.claim_sheet_sync_jobs(integer,integer) to service_role;

create function public.claim_one_lab_sheet_job(p_entity uuid, p_force boolean default false)
returns setof public.sheet_sync_logs language sql security definer set search_path = '' as $$
  select * from private.claim_lab_sheet_jobs(1, 5, p_entity, p_force) where p_entity is not null;
$$;
revoke all on function public.claim_one_lab_sheet_job(uuid,boolean) from public, anon, authenticated;
grant execute on function public.claim_one_lab_sheet_job(uuid,boolean) to service_role;

create function public.finish_lab_sheet_job(p_entity uuid, p_lease timestamptz, p_error text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.sheet_sync_logs set
    sync_status = case when revision > claimed_revision then 'PENDING'
      when p_error is null then 'SYNCED' else 'FAILED' end,
    synced_at = case when p_error is null then now() else synced_at end,
    error_message = left(p_error, 1000),
    claimed_revision = null
  where entity_id = p_entity and sync_status = 'SYNCING' and last_attempt_at = p_lease;
  return found;
end;
$$;
revoke all on function public.finish_lab_sheet_job(uuid,timestamptz,text) from public, anon, authenticated;
grant execute on function public.finish_lab_sheet_job(uuid,timestamptz,text) to service_role;
