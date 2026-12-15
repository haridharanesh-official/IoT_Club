'use client'

import { useActionState } from 'react'
import { joinEvent } from './actions'

export default function JoinEventButton({ id }: { id: string }) {
  const [message, action, busy] = useActionState(joinEvent, '')
  return <form action={action}>
    <input name="event" type="hidden" value={id} />
    <button disabled={busy} className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-50">
      {busy ? 'Saving…' : 'Register for event'}
    </button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </form>
}
