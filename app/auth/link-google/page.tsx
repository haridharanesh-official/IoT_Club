import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { startGoogleLink } from './actions'

export default async function GoogleLinkPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user?.email_confirmed_at) redirect('/auth/recover')
  if (user.identities?.some(({ provider }) => provider === 'google')) redirect('/auth/account')
  const { data: application } = await client.from('membership_applications').select('registration_id')
    .eq('user_id', user.id).maybeSingle()
  if (!application) redirect('/auth/account')
  const { error } = await searchParams

  return <section className="mx-auto my-12 max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6">
    <h1 className="text-2xl font-bold">Link your Google account</h1>
    <p className="text-sm">You recovered membership {application.registration_id}. Link a Google account you control to sign in to this membership in the future.</p>
    {error && <p role="alert" className="text-sm text-red-700">Google linking could not be completed. Try again, or contact the IoT Lab if your Google account is already linked elsewhere.</p>}
    <form action={startGoogleLink}>
      <button className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white">Link Google account</button>
    </form>
    <Link href="/auth/account" className="text-sm text-emerald-800 underline">Go to your account</Link>
  </section>
}
