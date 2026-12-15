'use client'

import { useActionState, type ReactNode } from 'react'
import { saveVisit } from './actions'

export default function VisitForm({ label, children }: { label: string; children: ReactNode }) {
  const [message, action, pending] = useActionState(saveVisit, '')
  return <form action={action} className="space-y-3">
    {children}
    <button disabled={pending} className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50">
      {pending ? 'Saving…' : label}
    </button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>
}
