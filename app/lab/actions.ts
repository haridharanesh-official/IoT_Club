'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

export async function saveEquipmentAction(_state: string, data: FormData) {
  const supabase = await createClient()
  const get = (key: string) => String(data.get(key) ?? '').trim()
  const action = get('action')
  let failure
  switch (action) {
    case 'register':
      ({ error: failure } = await supabase.rpc('register_lab_asset', {
        p_code: get('code'), p_name: get('name'), p_description: get('description'),
      }))
      break
    case 'request':
      ({ error: failure } = await supabase.rpc('request_lab_equipment', {
        p_asset: get('code'), p_start: get('start'), p_end: get('end'), p_purpose: get('purpose'),
      }))
      break
    case 'transition':
      ({ error: failure } = await supabase.rpc('transition_lab_equipment', {
        p_request: get('request'), p_next: get('status'),
      }))
      break
    default:
      return 'Unknown equipment action.'
  }
  if (failure) {
    return failure.code === '23505' ? 'This asset code or booking is already in use.'
      : 'The change could not be saved. Check dates, availability, and your permissions.'
  }
  revalidatePath('/lab', 'layout')
  revalidatePath('/teacher/hardware')
  return 'Equipment record saved.'
}
