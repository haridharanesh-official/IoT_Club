import { redirect } from 'next/navigation'
import { getVerifiedUser } from '@/lib/auth/server'
import { isAssessment, emptyAssessment } from '@/lib/self-assessment'
import { createClient } from '@/utils/supabase/server'
import AssessmentSettings from './settings'
import PersonalSettingsForm from './personal-settings'

export default async function AssessmentPage() {
  const user = await getVerifiedUser()
  if (!user) redirect('/login')
  const supabase = await createClient()
  const [application, profile, details] = await Promise.all([
    supabase.from('membership_applications').select('self_assessment').eq('user_id', user.id).single(),
    supabase.from('profiles').select('full_name').eq('id', user.id).single(),
    supabase.from('student_profiles')
      .select('mobile_number, profile_picture_url, degree_programme, department, semester, section, batch, show_dashboard_notifications')
      .eq('user_id', user.id).single(),
  ])
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-10">
    <h1 className="text-2xl font-bold">Profile settings</h1>
    {profile.error || details.error
      ? <p role="alert">Your personal settings are unavailable. Reload the page and try again.</p>
      : <PersonalSettingsForm initial={{
        name: profile.data.full_name ?? '', mobile: details.data.mobile_number,
        picture: details.data.profile_picture_url, degree: details.data.degree_programme,
        department: details.data.department,
        semester: details.data.semester, section: details.data.section, batch: details.data.batch,
        showNotifications: details.data.show_dashboard_notifications,
      }} />}
    {application.error ? <p role="alert">Your assessment is unavailable. Reload the page and try again.</p>
      : <AssessmentSettings initial={isAssessment(application.data.self_assessment) ? application.data.self_assessment : emptyAssessment} />}
  </main>
}
