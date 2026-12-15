import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { assessmentOptions, isAssessment } from '@/lib/self-assessment'

export default async function TeacherAnalyticsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('faculty_lab_assessments')
  const assessments = ((data ?? []) as Array<{ self_assessment: unknown }>).map((row) => row.self_assessment).filter(isAssessment)

  return <section className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6">
    <Link href="/teacher" className="text-emerald-800 underline">Faculty dashboard</Link>
    <h1 className="text-3xl font-bold">Technical knowledge self assessments</h1>
    {error ? <p role="alert">Assessments could not be loaded.</p>
      : assessments.length ? <>
        <p className="text-sm">Showing the most recent {assessments.length} approved member assessments available to faculty.</p>
        <dl className="divide-y rounded-xl border border-slate-200 bg-white">
          {assessmentOptions.knowledge.map((level) => <div key={level} className="flex justify-between gap-3 p-4">
            <dt>{level}</dt>
            <dd className="font-bold">{assessments.filter((row) => row.knowledge === level).length}</dd>
          </div>)}
        </dl>
      </> : <p>No approved member assessments are available.</p>}
  </section>
}
