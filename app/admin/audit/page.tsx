import { createClient } from '@/utils/supabase/server'

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

export default async function AuditAdminPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('audit_logs')
    .select('id, action, entity_type, created_at').order('created_at', { ascending: false }).limit(100)

  return <section className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Recent audit activity</h1>
    {error ? <p role="alert">The audit trail could not be loaded.</p>
      : data.length ? <ul className="divide-y rounded-xl border border-slate-200 bg-white">
        {data.map((row) => <li key={row.id} className="flex flex-wrap justify-between gap-2 p-4 text-sm">
          <p className="font-semibold">{row.action.replaceAll('_', ' ')}</p>
          <p>{row.entity_type.replaceAll('_', ' ')} · {dateFormat.format(new Date(row.created_at))}</p>
        </li>)}
      </ul> : <p>No audit activity recorded.</p>}
  </section>
}
