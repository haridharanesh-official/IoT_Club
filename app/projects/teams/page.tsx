import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { AddProjectMemberForm } from '../forms'

export const dynamic = 'force-dynamic'

export default async function TeamsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/projects/teams')
  const [profile, projects] = await Promise.all([
    supabase.from('profiles').select('role, membership_status').eq('id', user.id).maybeSingle(),
    supabase.from('projects').select('id, title, status, owner_id, mentor_id').order('created_at', { ascending: false }),
  ])
  if (profile.data?.role === 'STUDENT' && profile.data.membership_status !== 'APPROVED') redirect('/membership/status')
  const teams = await Promise.all((projects.data ?? []).map(async (project) => ({
    project, roster: await supabase.rpc('lab_project_team', { p_project_id: project.id }),
  })))

  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">Project teams</h1>
      <Link href="/projects" className="font-semibold text-emerald-800 underline">Lab projects</Link>
    </div>
    {projects.error ? <p role="alert">Project teams could not be loaded.</p>
      : teams.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {teams.map(({ project, roster }) => (
          <li key={project.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="break-words text-lg font-bold">{project.title}</h2>
            {roster.error ? <p role="alert">The team roster is unavailable.</p>
              : roster.data?.length ? <ul className="mt-2 list-disc pl-5 text-sm">
                {roster.data.map((member: { full_name: string | null; joined_at: string }, index: number) =>
                  <li key={index}>{member.full_name ?? 'Student member'}</li>)}
              </ul> : <p className="mt-2 text-sm text-slate-600">No additional team members.</p>}
            {(project.owner_id === user.id || project.mentor_id === user.id) &&
              ['PROPOSED', 'ACTIVE'].includes(project.status) && <AddProjectMemberForm project={project.id} />}
          </li>
        ))}
      </ul> : <p className="text-slate-600">You do not have any project teams yet.</p>}
  </section>
}
