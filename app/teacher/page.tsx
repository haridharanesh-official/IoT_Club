import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { resolveUserDestination } from '@/lib/auth/server'
import AssessmentSummary from '@/components/recruitment/AssessmentSummary'
import StaffOperationForm from './operations-form'

export const dynamic = 'force-dynamic'

export default async function TeacherPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.role !== 'TEACHER' && profile?.role !== 'ADMIN' && profile?.role !== 'SUPER_ADMIN') {
    const destination = await resolveUserDestination(user.id)
    redirect(destination)
  }

  const [{ data: assessments, error }, mentees, sessions] = await Promise.all([
    supabase.rpc('faculty_lab_assessments'),
    supabase.from('teacher_assignments').select('student_id, profiles!teacher_assignments_student_id_fkey(full_name)')
      .eq('teacher_id', user.id).order('assigned_at', { ascending: false }),
    supabase.from('attendance_sessions').select('id, title, starts_at, attendance_records(id, status)')
      .eq('created_by', user.id).order('starts_at', { ascending: false }).limit(15),
  ])
  const sessionDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  const control = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3'
  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Faculty dashboard</h1>
      <nav aria-label="Faculty tools" className="flex flex-wrap gap-4">
        <Link href="/teacher/hardware" className="font-semibold text-emerald-800 underline">Equipment requests</Link>
        <Link href="/lab/access" className="font-semibold text-emerald-800 underline">Lab visits</Link>
        <Link href="/teacher/analytics" className="font-semibold text-emerald-800 underline">Assessment analytics</Link>
        <Link href="/projects" className="font-semibold text-emerald-800 underline">Mentored projects</Link>
        <Link href="/announcements" className="font-semibold text-emerald-800 underline">Announcements</Link>
      </nav>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-bold">Assigned students</h2>
          {mentees.error ? <p role="alert">Mentoring assignments could not be loaded.</p>
            : mentees.data.length ? <ul className="list-disc pl-5">
              {mentees.data.map((mentee) => {
                const student = Array.isArray(mentee.profiles) ? mentee.profiles[0] : mentee.profiles
                return <li key={mentee.student_id}>{student?.full_name ?? 'Student member'}</li>
              })}
            </ul> : <p>No students have been assigned to you.</p>}
        </section>
        <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-bold">Recent attendance sessions</h2>
          {sessions.error ? <p role="alert">Attendance sessions could not be loaded.</p>
            : sessions.data.length ? <ul className="list-disc pl-5">
              {sessions.data.map((session) => <li key={session.id}>{session.title} · {sessionDate.format(new Date(session.starts_at))} · {session.attendance_records.length} attendance records</li>)}
            </ul> : <p>No attendance sessions have been recorded.</p>}
        </section>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <StaffOperationForm operation="session" label="Create attendance session">
          <label>Session name<input required name="title" maxLength={180} className={control} /></label>
          <label>Start time (IST)<input required name="start" type="datetime-local" className={control} /></label>
        </StaffOperationForm>
        {Boolean(sessions.data?.length && mentees.data?.length) && <StaffOperationForm operation="attend" label="Save attendance">
          <label>Session<select required name="session" className={control}>
            {sessions.data?.map((session) => <option key={session.id} value={session.id}>{session.title}</option>)}
          </select></label>
          <label>Student<select required name="student" className={control}>
            {mentees.data?.map((mentee) => {
              const student = Array.isArray(mentee.profiles) ? mentee.profiles[0] : mentee.profiles
              return <option key={mentee.student_id} value={mentee.student_id}>{student?.full_name ?? 'Student member'}</option>
            })}
          </select></label>
          <label>Status<select name="status" className={control}>
            <option value="PRESENT">Present</option><option value="ABSENT">Absent</option><option value="EXCUSED">Excused</option>
          </select></label>
        </StaffOperationForm>}
      </div>
      <h2 className="text-xl font-bold">Member self assessments</h2>
      {error ? <p role="alert">Assessments could not be loaded.</p>
        : assessments?.length ? assessments.map((row: { registration_id: string; full_name: string; self_assessment: unknown }) => (
          <details key={row.registration_id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
            <summary className="cursor-pointer font-semibold">{row.full_name} · {row.registration_id}</summary>
            <AssessmentSummary assessment={row.self_assessment} />
          </details>
        )) : <p>No approved members have submitted a structured assessment.</p>}
    </section>
  )
}
