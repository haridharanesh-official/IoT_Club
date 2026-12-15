import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import VisitForm from './visit-form'

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
const control = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3'

export default async function LabAccessPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('role,membership_status').eq('id', user.id).maybeSingle()
  const staff = ['TEACHER','ADMIN','SUPER_ADMIN'].includes(profile?.role ?? '')
  if (!staff && profile?.membership_status !== 'APPROVED') redirect('/membership/status')

  const { data, error } = await supabase.from('lab_access_requests')
    .select('id,student_id,starts_at,ends_at,purpose,status,profiles!lab_access_requests_student_id_fkey(full_name)')
    .order('starts_at', { ascending: false }).limit(100)

  return <section className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-6">
    <Link href="/lab" className="text-emerald-800 underline">Lab equipment</Link>
    <h1 className="text-3xl font-bold">Lab visits</h1>
    {!staff && <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-lg font-bold">Request a supervised visit</h2>
      <VisitForm label="Submit visit request">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Start time (IST)<input required type="datetime-local" name="start" className={control} /></label>
          <label>End time (IST)<input required type="datetime-local" name="end" className={control} /></label>
        </div>
        <label className="block">Purpose<textarea required name="purpose" maxLength={500} className={control} /></label>
      </VisitForm>
    </div>}
    <h2 className="text-xl font-bold">{staff ? 'Visit requests' : 'My visit requests'}</h2>
    {error ? <p role="alert">Visit requests could not be loaded.</p>
      : data.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {data.map((row) => {
          const student = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
          return <li key={row.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold">{row.status}</p>
            {staff && student?.full_name && <p>{student.full_name}</p>}
            <p className="text-sm">{dateFormat.format(new Date(row.starts_at))} to {dateFormat.format(new Date(row.ends_at))}</p>
            <p className="break-words">{row.purpose}</p>
            {staff && row.status === 'REQUESTED' ? <VisitForm label="Record decision">
              <input type="hidden" name="request" value={row.id} />
              <label>Decision<select name="status" className={control}><option value="APPROVED">Approve</option><option value="DECLINED">Decline</option></select></label>
            </VisitForm> : (staff || row.student_id === user.id) && ['REQUESTED','APPROVED'].includes(row.status) &&
              <VisitForm label="Cancel visit">
                <input type="hidden" name="request" value={row.id} />
                <input type="hidden" name="status" value="CANCELLED" />
              </VisitForm>}
          </li>
        })}
      </ul> : <p>No visit requests have been recorded.</p>}
  </section>
}
