create function public.publish_lab_announcement(p_title text,p_message text,p_audience text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare announcement uuid;
begin
  if not private.has_role(array['ADMIN','SUPER_ADMIN']::public.app_role[])
  then raise exception 'Administrator privileges required' using errcode = '42501'; end if;
  if nullif(btrim(p_title),'') is null or length(btrim(p_title)) > 180
    or nullif(btrim(p_message),'') is null or length(btrim(p_message)) > 2500
    or p_audience is null or p_audience not in ('ALL','STUDENT','TEACHER','ADMIN')
  then raise exception 'Invalid announcement' using errcode = '22023'; end if;
  insert into public.announcements(title,message,audience,published,published_at,created_by)
    values(btrim(p_title),btrim(p_message),p_audience,true,now(),auth.uid()) returning id into announcement;
  return announcement;
end;
$$;
revoke all on function public.publish_lab_announcement(text,text,text) from public, anon;
grant execute on function public.publish_lab_announcement(text,text,text) to authenticated;
