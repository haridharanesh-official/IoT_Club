'use client'

import { useRef, useState, type FormEvent } from 'react'
import { createClient } from '@/utils/supabase/client'

export default function RecoverMembershipPage() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)

  async function recover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim().toLowerCase()
    submitting.current = true
    setBusy(true)
    setMessage('')
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email, options: { shouldCreateUser: false, emailRedirectTo: new URL('/auth/callback?next=/auth/link-google', window.location.origin).toString() },
      })
      setMessage(error?.status === 429 ? 'Too many requests. Wait a few minutes and try again.'
        : 'If an account exists for that email, a recovery link will arrive shortly. Open it in this browser.')
    } catch {
      setMessage('Recovery is temporarily unavailable. Please try again.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return <section className="mx-auto my-12 max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6">
    <h1 className="text-2xl font-bold">Recover existing membership</h1>
    <p className="text-sm">Use the email address on your existing membership. The recovery link lets you verify ownership before linking Google.</p>
    <form onSubmit={recover} className="space-y-4">
      <label className="block text-sm font-semibold">Membership email
        <input name="email" type="email" autoComplete="email" required className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" />
      </label>
      <button disabled={busy} className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white">{busy ? 'Sending…' : 'Send recovery link'}</button>
    </form>
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>
}
