import { redirect } from 'next/navigation'
import { getVerifiedUser, resolveUserDestination } from '@/lib/auth/server'
import RegistrationForm from './registration-form'

export const dynamic = 'force-dynamic'

export default async function RegisterPage() {
  const user = await getVerifiedUser()
  if (!user) redirect('/login')
  const destination = await resolveUserDestination(user.id)
  if (destination !== '/register') redirect(destination)
  if (!user.identities?.some(({ provider }) => provider === 'google')) redirect('/login')

  const name = user.user_metadata.full_name ?? user.user_metadata.name
  return <RegistrationForm initialName={typeof name === 'string' ? name : ''} />
}
