import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { isAssessment } from '@/lib/self-assessment'
import AssessmentSummary from '@/components/recruitment/AssessmentSummary'

export default async function SkillPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const [assessment, skills, interests] = await Promise.all([
    supabase.from('membership_applications').select('self_assessment').eq('user_id', user.id).maybeSingle(),
    supabase.from('student_skills').select('skill, level').eq('user_id', user.id).order('skill'),
    supabase.from('student_interests').select('interest').eq('user_id', user.id).order('interest'),
  ])

  return <section className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
    <Link href="/learn" className="text-emerald-800 underline">Learning resources</Link>
    <h1 className="text-3xl font-bold">My skills and interests</h1>
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      {assessment.error || skills.error || interests.error ? <p role="alert">Some profile information could not be loaded.</p> : null}
      {isAssessment(assessment.data?.self_assessment) ? <AssessmentSummary assessment={assessment.data.self_assessment} />
        : <>
          <p>{skills.data?.length ? skills.data.map(({ skill }) => skill).join(', ') : 'No skills recorded.'}</p>
          <p>{interests.data?.length ? interests.data.map(({ interest }) => interest).join(', ') : 'No interests recorded.'}</p>
        </>}
      <Link href="/dashboard/assessment" className="font-semibold text-emerald-800 underline">Update your self assessment</Link>
    </div>
  </section>
}
