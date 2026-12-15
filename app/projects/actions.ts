'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function saveProject(_previous: string, formData: FormData) {
  const supabase = await createClient()
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  if (!title || title.length > 180 || description.length > 2000) return 'Check the project title and description.'
  const { error } = await supabase.rpc('create_lab_project', { p_title: title, p_description: description })
  if (error) return 'Could not create the project. Approved student membership is required.'
  revalidatePath('/projects')
  revalidatePath('/dashboard')
  return 'Project created.'
}

export async function addProjectMember(_previous: string, formData: FormData) {
  const supabase = await createClient()
  const registration = String(formData.get('registration') ?? '').trim()
  const project = String(formData.get('project') ?? '')
  if (!registration || registration.length > 80) return 'Enter a valid registration ID.'
  const { error } = await supabase.rpc('add_lab_project_member', { p_project_id: project, p_registration_id: registration })
  if (error) return 'Could not add the student. Check the registration ID and project permissions.'
  revalidatePath('/projects/teams')
  return 'Project team updated.'
}

export async function saveProjectTask(_previous: string, form: FormData) {
  const get = (key: string) => String(form.get(key) ?? '').trim()
  const supabase = await createClient()
  const result = get('task')
    ? await supabase.rpc('set_lab_project_task_status', { p_task: get('task'), p_status: get('status') })
    : await supabase.rpc('assign_lab_project_task', {
      p_project: get('project'), p_registration: get('registration'), p_title: get('title'), p_due: get('due') || null,
    })
  if (result.error) return 'The task could not be saved. Check the details and project permissions.'
  revalidatePath('/projects/teams')
  revalidatePath('/dashboard')
  return 'Task saved.'
}
