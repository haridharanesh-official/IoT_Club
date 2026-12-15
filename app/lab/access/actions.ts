'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function saveVisit(_previous: string, form: FormData) {
  const get = (key: string) => String(form.get(key) ?? '').trim()
  const supabase = await createClient()
  const request = get('request')
  const [start, end] = [get('start'), get('end')]
  if (!request && ![start, end].every((time) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time))) {
    return 'Enter the visit start and end times.'
  }
  const result = request
    ? await supabase.rpc('review_lab_access', { p_request: request, p_status: get('status') })
    : await supabase.rpc('request_lab_access', { p_starts_at: `${start}+05:30`, p_ends_at: `${end}+05:30`, p_purpose: get('purpose') })
  if (result.error) return 'The visit could not be updated. Check the visit times and permissions.'
  revalidatePath('/lab/access')
  return 'Visit record saved.'
}
