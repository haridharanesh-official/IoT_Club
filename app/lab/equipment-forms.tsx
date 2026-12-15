'use client'

import { useActionState, type ReactNode } from 'react'
import { saveEquipmentAction } from './actions'

const control = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3'

function EquipmentForm({ action, children, label }: { action: string; children: ReactNode; label: string }) {
  const [message, submit, busy] = useActionState(saveEquipmentAction, '')
  return <form action={submit} className="space-y-3">
    <input type="hidden" name="action" value={action} />
    {children}
    <button className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50" disabled={busy}>
      {busy ? 'Saving…' : label}
    </button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>
}

export function RegisterAssetForm() {
  return <EquipmentForm action="register" label="Add asset">
    <h2 className="text-lg font-bold">Register verified equipment</h2>
    <label>Asset code<input name="code" required maxLength={40} className={control} /></label>
    <label>Name<input name="name" required maxLength={160} className={control} /></label>
    <label>Description<textarea name="description" maxLength={1000} className={control} /></label>
  </EquipmentForm>
}

export function RequestAssetForm({ code }: { code: string }) {
  return <EquipmentForm action="request" label="Request booking">
    <input name="code" type="hidden" value={code} />
    <div className="grid gap-2 sm:grid-cols-2">
      <label>From<input name="start" type="date" required className={control} /></label>
      <label>Through<input name="end" type="date" required className={control} /></label>
    </div>
    <label>Purpose<textarea name="purpose" required maxLength={500} className={control} /></label>
  </EquipmentForm>
}

const transitions: Record<string, Record<string, string>> = {
  REQUESTED: { BOOKED: 'Approve booking', DECLINED: 'Decline request' },
  BOOKED: { CHECKED_OUT: 'Check out', CANCELLED: 'Cancel booking' },
  CHECKED_OUT: { RETURNED: 'Record return' },
}

export function ReviewRequestForm({ id, status }: { id: string; status: string }) {
  const available = transitions[status]
  if (!available) return null
  return <EquipmentForm action="transition" label="Update request">
    <input type="hidden" name="request" value={id} />
    <label>Action<select name="status" className={control}>
      {Object.entries(available).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
  </EquipmentForm>
}
