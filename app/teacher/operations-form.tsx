'use client'

import { useActionState, type ReactNode } from 'react'
import { staffOperation } from './operations'

export default function StaffOperationForm({ operation, label, children }: { operation: string; label: string; children: ReactNode }) {
  const [message, action, busy] = useActionState(staffOperation, '')
  return <form action={action} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
    <input type="hidden" name="operation" value={operation} />
    {children}
    <button disabled={busy} className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50">
      {busy ? 'Saving…' : label}
    </button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>
}
