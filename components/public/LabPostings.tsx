import { createClient } from '@/utils/supabase/server'

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })

export default async function LabPostings({ type }: { type: 'CHALLENGE' | 'OPPORTUNITY' | 'ACHIEVEMENT' }) {
  const client = await createClient()
  const today = localDay.format(new Date())
  const { data, error } = await client.from('lab_postings').select('id,title,details,action_url,closes_on')
    .eq('category', type).or(`closes_on.is.null,closes_on.gte.${today}`)
    .order('created_at', { ascending: false }).limit(50)
  const title = { CHALLENGE: 'Lab challenges', OPPORTUNITY: 'Member opportunities', ACHIEVEMENT: 'Lab achievements' }[type]
  return <section className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">{title}</h1>
    {error ? <p role="alert">Listings could not be loaded.</p>
      : data.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {data.map((item) => <li key={item.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="break-words text-lg font-bold">{item.title}</h2>
          <p className="whitespace-pre-wrap break-words text-sm">{item.details}</p>
          {item.closes_on && <p className="text-sm">Closes {dateFormat.format(new Date(item.closes_on))}</p>}
          {item.action_url && <a href={item.action_url} rel="noopener noreferrer" className="font-semibold text-emerald-800 underline">Details</a>}
        </li>)}
      </ul> : <p>No current listings have been published.</p>}
  </section>
}
