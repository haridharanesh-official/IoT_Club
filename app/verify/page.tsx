'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

export default function VerifyCertificatePage() {
  const router = useRouter()
  const [identifier, setIdentifier] = useState('')
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = identifier.trim()
    if (id) router.push(`/verify/${encodeURIComponent(id)}`)
  }

  return <section className="mx-auto max-w-xl space-y-4 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Verify a lab certificate</h1>
    <p className="text-sm">Enter the verification ID printed on an issued certificate.</p>
    <form onSubmit={verify} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <label>Certificate verification ID
        <input required maxLength={80} value={identifier} onChange={(event) => setIdentifier(event.target.value)}
          className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3" />
      </label>
      <button className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white">Check certificate</button>
    </form>
  </section>
}
