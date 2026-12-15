import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })

export default async function AnnouncementsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data, error } = await supabase.from('announcements').select('id,title,message,published_at')
    .eq('published', true).order('published_at', { ascending: false }).limit(30)

  return <section className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Lab announcements</h1>
    {error ? <p role="alert">Announcements could not be loaded.</p>
      : data.length ? <ul className="space-y-4">
        {data.map((record) => <li key={record.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="break-words text-lg font-semibold">{record.title}</h2>
          {record.published_at && <time dateTime={record.published_at} className="text-sm text-slate-600">{dateFormat.format(new Date(record.published_at))}</time>}
          <p className="whitespace-pre-wrap break-words">{record.message}</p>
        </li>)}
      </ul> : <p>No published announcements are available to your account.</p>}
  </section>
}
