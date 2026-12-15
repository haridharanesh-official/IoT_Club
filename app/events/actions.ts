'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function joinEvent(_previous: string, form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('join_lab_event', { p_event: String(form.get('event') ?? '') })
  if (error) return 'Could not register. The event may be full or registration may have closed.'
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return 'Event registration saved.'
}
