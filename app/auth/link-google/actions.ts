'use server'

import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function startGoogleLink() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email_confirmed_at) redirect('/auth/recover')
  if (user.identities?.some(({ provider }) => provider === 'google')) redirect('/auth/account')

  const { data: profile } = await supabase.from('profiles').select('id').eq('id', user.id).maybeSingle()
  const { data: application } = await supabase.from('membership_applications').select('id')
    .eq('user_id', user.id).maybeSingle()
  if (!profile || !application) redirect('/login')

  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  const origin = appUrl ?? (await headers()).get('origin')
  if (!origin) redirect('/auth/link-google?error=unavailable')
  const callback = new URL('/auth/callback?next=/auth/link-google', origin)
  const { data, error } = await supabase.auth.linkIdentity({
    provider: 'google',
    options: { redirectTo: callback.toString(), skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  })
  if (error || !data?.url) redirect('/auth/link-google?error=unavailable')

  const cookieStore = await cookies()
  cookieStore.set('iot_google_link_uid', user.id, {
    httpOnly: true, secure: callback.protocol === 'https:', sameSite: 'lax', maxAge: 600, path: '/auth/callback',
  })
  redirect(data.url)
}
