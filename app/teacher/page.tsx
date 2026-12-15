import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { resolveUserDestination } from '@/lib/auth/server'
import { TeacherPortal } from "@/components/teacher/TeacherPortal"
import AssessmentSummary from '@/components/recruitment/AssessmentSummary'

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

  const { data: assessments, error } = await supabase.rpc('faculty_lab_assessments')
  return <>
    <section className="mx-auto max-w-7xl space-y-3 px-4 pt-8 sm:px-6">
      <h1 className="text-xl font-bold">Member self assessments</h1>
      {error ? <p role="alert">Assessments could not be loaded.</p>
        : assessments?.length ? assessments.map((row: { registration_id: string; full_name: string; self_assessment: unknown }) => (
          <details key={row.registration_id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
            <summary className="cursor-pointer font-semibold">{row.full_name} · {row.registration_id}</summary>
            <AssessmentSummary assessment={row.self_assessment} />
          </details>
        )) : <p>No approved members have submitted a structured assessment.</p>}
    </section>
    <TeacherPortal />
  </>
}
