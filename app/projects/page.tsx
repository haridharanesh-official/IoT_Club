import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { CreateProjectForm } from './forms'

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/projects')
  const [profile, projects] = await Promise.all([
    supabase.from('profiles').select('role, membership_status').eq('id', user.id).maybeSingle(),
    supabase.from('projects').select('id, title, description, status, owner_id').order('created_at', { ascending: false }),
  ])
  const student = profile.data?.role === 'STUDENT'
  if (student && profile.data?.membership_status !== 'APPROVED') redirect('/membership/status')

  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">Lab projects</h1>
      <Link href="/projects/teams" className="font-semibold text-emerald-800 underline">Project teams</Link>
    </div>
    {projects.error ? <p role="alert">Projects could not be loaded. Reload the page and try again.</p>
      : projects.data.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {projects.data.map((project) => <li key={project.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="break-words text-lg font-bold">{project.title}</h2>
          <p className="mt-1 text-sm font-medium">{project.status}{project.owner_id === user.id ? ' · Project owner' : ''}</p>
          {project.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{project.description}</p>}
        </li>)}
      </ul> : <p className="text-slate-600">You do not have any projects yet.</p>}
    {student && <CreateProjectForm />}
  </section>
}
