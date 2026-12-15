import { redirect } from 'next/navigation'
import { StudentDashboard } from "@/components/student/StudentDashboard"
import { resolveUserDestination } from '@/lib/auth/server'
import { createClient } from '@/utils/supabase/server'
import { getStudentDashboardData } from '@/lib/student/dashboard'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const destination = await resolveUserDestination()
  if (destination !== '/dashboard') {
    redirect(destination)
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const [dashboardData, attendance, tasks] = await Promise.all([
    getStudentDashboardData(user.id, supabase),
    supabase.from('attendance_records').select('id, status, recorded_at, attendance_sessions(title)')
      .eq('student_id', user.id).order('recorded_at', { ascending: false }).limit(8),
    supabase.from('lab_project_tasks').select('id,title,status,due_on')
      .eq('assignee_id', user.id).neq('status','DONE').order('due_on', { nullsFirst: false }).limit(8),
  ])
  if (!dashboardData) {
    redirect('/membership/status')
  }

  const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })
  return <>
    <StudentDashboard initialData={dashboardData} />
    <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-10 sm:grid-cols-2 sm:px-6 lg:px-8" aria-label="Student activity">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold">Attendance history</h2>
        {attendance.error ? <p role="alert">Your attendance records could not be loaded.</p>
          : attendance.data.length ? <ul className="mt-3 divide-y">
            {attendance.data.map((row) => {
              const session = Array.isArray(row.attendance_sessions) ? row.attendance_sessions[0] : row.attendance_sessions
              return <li key={row.id} className="py-2 text-sm">
                <span className="font-semibold">{session?.title ?? 'Lab session'}</span> · {row.status} · {dateFormat.format(new Date(row.recorded_at))}
              </li>
            })}
          </ul> : <p className="mt-2 text-sm">No attendance has been recorded for you.</p>}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold">My open project tasks</h2>
        {tasks.error ? <p role="alert">Your tasks could not be loaded.</p>
          : tasks.data.length ? <ul className="mt-3 divide-y">
            {tasks.data.map((task) => <li key={task.id} className="break-words py-2 text-sm">
              <span className="font-semibold">{task.title}</span> · {task.status.replaceAll('_', ' ')}
              {task.due_on && ` · Due ${task.due_on}`}
            </li>)}
          </ul> : <p className="mt-2 text-sm">You have no open project tasks.</p>}
        <Link className="mt-3 inline-block text-sm font-semibold text-emerald-800 underline" href="/projects/teams">Open project teams</Link>
      </div>
    </section>
  </>
}
