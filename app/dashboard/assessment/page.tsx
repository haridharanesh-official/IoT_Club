import { redirect } from 'next/navigation'
import { getVerifiedUser } from '@/lib/auth/server'
import { isAssessment, emptyAssessment } from '@/lib/self-assessment'
import { createClient } from '@/utils/supabase/server'
import AssessmentSettings from './settings'

export default async function AssessmentPage() {
  const user = await getVerifiedUser()
  if (!user) redirect('/login')
  const supabase = await createClient()
  const { data, error } = await supabase.from('membership_applications')
    .select('self_assessment').eq('user_id', user.id).single()
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-10">
    <h1 className="text-2xl font-bold">Profile settings</h1>
    {error ? <p role="alert">Your assessment is unavailable. Reload the page and try again.</p>
      : <AssessmentSettings initial={isAssessment(data.self_assessment) ? data.self_assessment : emptyAssessment} />}
  </main>
}
