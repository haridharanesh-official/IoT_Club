import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export default async function LearnPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const [courses, progress] = await Promise.all([
    supabase.from('courses').select('id, title, description, learning_modules(id, title, description, position, published)')
      .eq('published', true).order('title'),
    supabase.from('student_progress').select('module_id, status').eq('student_id', user.id),
  ])
  const statuses = new Map(progress.data?.map((record) => [record.module_id, record.status]))

  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">Learning resources</h1>
      <Link href="/learn/skills" className="font-semibold text-emerald-800 underline">My skills and interests</Link>
    </div>
    {progress.error && <p role="alert">Your learning progress could not be loaded.</p>}
    {courses.error ? <p role="alert">Courses could not be loaded.</p>
      : courses.data.length ? <ul className="space-y-4">
        {courses.data.map((course) => {
          const modules = course.learning_modules.filter((module) => module.published).sort((a, b) => a.position - b.position)
          return <li key={course.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="text-xl font-bold">{course.title}</h2>
            {course.description && <p className="whitespace-pre-wrap break-words text-sm">{course.description}</p>}
            {modules.length ? <ol className="list-decimal space-y-2 pl-5">
              {modules.map((module) => <li key={module.id} className="text-sm">
                <span className="font-semibold">{module.title}</span>
                {statuses.has(module.id) && <span className="ml-2 text-slate-600">{statuses.get(module.id)?.replaceAll('_', ' ')}</span>}
                {module.description && <p className="whitespace-pre-wrap break-words">{module.description}</p>}
              </li>)}
            </ol> : <p className="text-sm text-slate-600">No published modules.</p>}
          </li>
        })}
      </ul> : <p className="text-slate-600">No published courses are available to your account yet.</p>}
  </section>
}
