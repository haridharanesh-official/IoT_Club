import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import JoinEventButton from './join-button'

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

export default async function EventsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const results = user ? await Promise.all([
    supabase.from('events').select('id,title,description,starts_at,venue').eq('published', true)
      .gte('starts_at', new Date().toISOString()).order('starts_at').limit(50),
    supabase.from('event_registrations').select('event_id').eq('student_id', user.id),
    supabase.from('profiles').select('role,membership_status').eq('id', user.id).maybeSingle(),
  ]) : null

  return <section className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Lab events</h1>
    {!results ? <p><Link href="/login" className="font-semibold text-emerald-800 underline">Sign in</Link> to see upcoming member events.</p>
      : results[0].error || results[1].error || results[2].error ? <p role="alert">Events or registrations could not be loaded.</p>
      : !results[0].data?.length ? <p>No upcoming events are available to your account.</p>
      : <ul className="grid gap-4 sm:grid-cols-2">
        {results[0].data.map((event) => <li key={event.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="break-words text-lg font-semibold">{event.title}</h2>
          <p className="text-sm">{dateFormat.format(new Date(event.starts_at))}{event.venue && ` · ${event.venue}`}</p>
          {event.description && <p className="whitespace-pre-wrap break-words text-sm">{event.description}</p>}
          {results[1].data?.some((row) => row.event_id === event.id) ? <p className="font-semibold text-emerald-800">Registered</p>
            : results[2].data?.role === 'STUDENT' && results[2].data.membership_status === 'APPROVED' && <JoinEventButton id={event.id} />}
        </li>)}
      </ul>}
  </section>
}
