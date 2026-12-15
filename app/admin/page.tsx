import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

const sections = [
  ['Membership review', '/admin/membership'],
  ['Audit trail', '/admin/audit'],
  ['Equipment inventory', '/lab/inventory'],
  ['Lab projects', '/projects'],
] as const

export default async function AdminPage() {
  const supabase = await createClient()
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
  </section>
}
