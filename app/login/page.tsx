'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { signInWithGoogle } from '@/lib/auth/client'

export default function LoginPage() {
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('auth_error')) {
      setError('Google sign-in could not be completed. Please try again.')
    }
  }, [])

  async function continueWithGoogle() {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    const next = new URLSearchParams(window.location.search).get('next')
    const result = await signInWithGoogle(next ?? undefined)
    if (!result.ok) {
      setError('Google sign-in is unavailable. Please try again.')
      setBusy(false)
      submitting.current = false
    }
  }

  return (
    <div className="mx-auto my-16 max-w-md px-4">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Sign in to IoT Lab</h1>
        <p className="text-sm text-slate-600">Use the Google account connected to your membership email.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="button" onClick={continueWithGoogle} disabled={busy}
          className="min-h-11 w-full rounded-lg border border-slate-300 px-4 font-semibold hover:bg-slate-50 disabled:opacity-60">
          {busy ? 'Connecting to Google…' : 'Continue with Google'}
        </button>
        <Link href="/auth/recover" className="block text-sm text-emerald-800 underline">Recover an existing membership</Link>
      </div>
    </div>
  )
}
