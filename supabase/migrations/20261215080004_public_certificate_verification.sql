create function public.verify_lab_certificate(p_certificate uuid)
returns table (title text, provider text, issued_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.title, c.provider, record.issued_at
  from public.student_certifications record
  join public.certifications c on c.id=record.certification_id
  where record.id=p_certificate and record.status='COMPLETED'
    and record.verification_status='VERIFIED' and record.issued_at is not null;
$$;
revoke all on function public.verify_lab_certificate(uuid) from public;
grant execute on function public.verify_lab_certificate(uuid) to anon,authenticated;
