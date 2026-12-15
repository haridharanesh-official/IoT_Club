'use client'

import { useRef, useState, type FormEvent } from 'react'
import SelfAssessment from '@/components/recruitment/SelfAssessment'
import { isAssessment, type Assessment } from '@/lib/self-assessment'
import { createClient } from '@/utils/supabase/client'

export default function AssessmentSettings({ initial }: { initial: Assessment }) {
  const [value, setValue] = useState(initial)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    if (!isAssessment(value)) {
      setNotice('Select an answer in every category.')
      return
    }
    saving.current = true
    setBusy(true)
    setNotice('')
    try {
      const { error } = await createClient().rpc('update_lab_assessment', { answers: value })
      if (!error) {
        void fetch('/api/internal/google-sheets/sync/self', { method: 'POST', keepalive: true }).catch(() => {})
      }
      setNotice(error ? 'Your changes could not be saved. Please try again.' : 'Self assessment saved.')
    } catch {
      setNotice('Your changes could not be saved. Check your connection and try again.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return <form onSubmit={save} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
    <fieldset disabled={busy} className="space-y-4">
      <SelfAssessment value={value} onChange={setValue} />
      <button className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white">
        {busy ? 'Saving…' : 'Save self assessment'}
      </button>
      {notice && <p role="status">{notice}</p>}
    </fieldset>
  </form>
}
