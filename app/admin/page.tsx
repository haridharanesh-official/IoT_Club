import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import StaffOperationForm from '@/app/teacher/operations-form'

export const dynamic = 'force-dynamic'

const sections = [
  ['Membership review', '/admin/membership'],
  ['Audit trail', '/admin/audit'],
  ['Equipment inventory', '/lab/inventory'],
  ['Lab visits', '/lab/access'],
  ['Lab projects', '/projects'],
  ['Announcements', '/announcements'],
  ['Events', '/events'],
] as const

export default async function AdminPage() {
  const supabase = await createClient()
  const teachers = await supabase.from('profiles').select('id,full_name').eq('role','TEACHER').order('full_name')
  const metrics = await Promise.all([
    supabase.from('membership_applications').select('id', { count: 'exact', head: true }).eq('status', 'PENDING'),
    supabase.from('membership_applications').select('id', { count: 'exact', head: true }).eq('status', 'APPROVED'),
    supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'ACTIVE'),
    supabase.from('lab_equipment_requests').select('id', { count: 'exact', head: true }).eq('status', 'CHECKED_OUT'),
  ])
  const labels = ['Pending applications', 'Approved members', 'Active projects', 'Equipment checked out']

  return <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Lab administration</h1>
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric, index) => <div key={labels[index]} className="rounded-xl border border-slate-200 bg-white p-4">
        <dt className="text-sm text-slate-600">{labels[index]}</dt>
        <dd className="mt-2 text-xl font-bold">{metric.error ? 'Unavailable' : metric.count ?? 'Unavailable'}</dd>
      </div>)}
    </dl>
    <nav aria-label="Administration tools" className="flex flex-wrap gap-4">
      {sections.map(([label, href]) => <Link key={href} href={href}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-emerald-800">{label}</Link>)}
    </nav>
    <h2 className="text-xl font-bold">Mentor assignments</h2>
    {teachers.error ? <p role="alert">Faculty accounts could not be loaded.</p>
      : teachers.data.length ? <StaffOperationForm operation="assign" label="Assign mentor">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Faculty mentor
            <select required name="teacher" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3">
              {teachers.data.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.full_name ?? 'Faculty member'}</option>)}
            </select>
          </label>
          <label>Student registration ID<input required name="registration" maxLength={80} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        </div>
      </StaffOperationForm> : <p>No faculty accounts are available.</p>}
    <h2 className="text-xl font-bold">Publish an announcement</h2>
    <StaffOperationForm operation="announce" label="Publish announcement">
      <label className="block text-sm">Title<input name="title" required maxLength={180} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
      <label className="block text-sm">Message<textarea name="message" required rows={4} maxLength={2500} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <label className="block text-sm">Audience<select name="audience" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3">
        <option value="ALL">All members</option><option value="STUDENT">Students</option>
        <option value="TEACHER">Faculty</option><option value="ADMIN">Administrators</option>
      </select></label>
    </StaffOperationForm>
    <h2 className="text-xl font-bold">Publish a listing or achievement</h2>
    <StaffOperationForm operation="posting" label="Publish listing">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Category<select name="category" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3">
          <option value="CHALLENGE">Lab challenge</option><option value="OPPORTUNITY">Member opportunity</option>
          <option value="ACHIEVEMENT">Lab achievement</option>
        </select></label>
        <label>Title<input required name="title" maxLength={180} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        <label>Application URL<input name="url" type="url" maxLength={1024} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        <label>Closing date<input name="close" type="date" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
      </div>
      <label className="block">Details<textarea required name="details" rows={4} maxLength={2500} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
    </StaffOperationForm>
    <h2 className="text-xl font-bold">Publish an event</h2>
    <StaffOperationForm operation="event" label="Publish event">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Event title<input required name="title" maxLength={180} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        <label>Starts at (IST)<input required name="start" type="datetime-local" className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        <label>Venue<input name="venue" maxLength={180} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
        <label>Maximum participants<input name="capacity" type="number" min={1} max={10000} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" /></label>
      </div>
      <label className="block">Description<textarea name="description" rows={3} maxLength={2500} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
    </StaffOperationForm>
  </section>
}
