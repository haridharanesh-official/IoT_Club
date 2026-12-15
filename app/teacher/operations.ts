'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function staffOperation(_previous: string, form: FormData) {
  const get = (key: string) => String(form.get(key) ?? '').trim()
  const supabase = await createClient()
  let result
  switch (get('operation')) {
    case 'assign':
      result = await supabase.rpc('assign_lab_mentor', { p_teacher: get('teacher'), p_registration_id: get('registration') })
      break
    case 'session': {
      const local = get('start')
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return 'Enter a valid session start time.'
      result = await supabase.rpc('create_lab_attendance_session', { p_title: get('title'), p_start: `${local}+05:30` })
      break
    }
    case 'attend':
      result = await supabase.rpc('record_lab_attendance', {
        p_session: get('session'), p_student: get('student'), p_status: get('status'),
      })
      break
    case 'announce':
      result = await supabase.rpc('publish_lab_announcement', {
        p_title: get('title'), p_message: get('message'), p_audience: get('audience'),
      })
      if (!result.error) revalidatePath('/announcements')
      break
    case 'event': {
      const local = get('start')
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return 'Enter a valid event start time.'
      result = await supabase.rpc('publish_lab_event', {
        p_title: get('title'), p_description: get('description'), p_venue: get('venue'),
        p_start: `${local}+05:30`, p_capacity: get('capacity') ? Number(get('capacity')) : null,
      })
      if (!result.error) revalidatePath('/events')
      break
    }
    case 'posting':
      result = await supabase.rpc('publish_lab_posting', {
        p_category: get('category'), p_title: get('title'), p_details: get('details'),
        p_url: get('url'), p_close: get('close') || null,
      })
      if (!result.error) {
        revalidatePath('/challenges')
        revalidatePath('/opportunities')
        revalidatePath('/achievements')
      }
      break
    default:
      return 'Unknown operation.'
  }
  if (result.error) return 'The change could not be saved. Check the details and your permissions.'
  revalidatePath('/teacher')
  revalidatePath('/admin')
  return 'Record saved.'
}
