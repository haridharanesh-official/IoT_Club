'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import SelfAssessment from '@/components/recruitment/SelfAssessment'
import { departments, emptyAssessment, isAssessment } from '@/lib/self-assessment'
import { createClient } from '@/utils/supabase/client'

export default function RegistrationForm({ initialName }: { initialName: string }) {
  const router = useRouter()
  const submitting = useRef(false)
  const [assessment, setAssessment] = useState(emptyAssessment)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const control = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-slate-900'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    setError('')
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const registerNo = String(form.get('registerNo') ?? '').trim()
    const department = departments.find((value) => value === form.get('department'))
    const year = Number(form.get('year'))
    if (!name || name.length > 160 || !/^[A-Za-z0-9][A-Za-z0-9 /-]{0,39}$/.test(registerNo) ||
      !department || ![1, 2, 3, 4].includes(year) || !isAssessment(assessment)) {
      setError('Check your registration details and select an answer in each self-assessment category.')
      return
    }
    submitting.current = true
    setBusy(true)
    try {
      const { error: failure } = await createClient().rpc('submit_lab_registration', {
        student_name: name, register_no: registerNo, department_name: department,
        study_year: year, answers: assessment, consent_confirmed: true,
      })
      if (failure) {
        setError(failure.code === '23505' ? 'That register number is already in use. Check the number or contact the IoT Lab.'
          : failure.code === '28000' ? 'Sign in with Google before submitting your registration.'
          : failure.code === '42501' ? 'This account cannot submit a student registration. Check your membership status or contact the IoT Lab.'
          : failure.code === '22023' || failure.code === '23514'
            ? 'The registration details did not pass validation. Check your details and each Self Assessment answer before retrying.'
            : 'Registration could not be saved. Try again or contact the IoT Lab.')
        return
      }
      void fetch('/api/internal/google-sheets/sync/self', { method: 'POST', keepalive: true }).catch(() => {})
      router.replace('/membership/status')
      router.refresh()
    } catch {
      setError('Registration could not be saved. Check your connection and try again.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold">IoT Lab registration</h1>
      <p className="mb-6 text-sm text-slate-600">Your Google account provides your email. The IoT Lab reviews your application after submission.</p>
      <form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-8">
        <fieldset disabled={busy} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Name
              <input name="name" autoComplete="name" defaultValue={initialName} required maxLength={160} className={control} />
            </label>
            <label className="text-sm font-medium">Register No
              <input name="registerNo" autoCapitalize="characters" required maxLength={40} className={control} />
            </label>
            <label className="text-sm font-medium">Department
              <select name="department" required defaultValue="" className={control}>
                <option value="" disabled>Select your department</option>
                {departments.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Year of Study
              <select name="year" required defaultValue="" className={control}>
                <option value="" disabled>Select your year</option>
                {[1, 2, 3, 4].map((year) => <option key={year} value={year}>Year {year}</option>)}
              </select>
            </label>
          </div>
          <SelfAssessment value={assessment} onChange={setAssessment} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <p id="registration-consent" className="text-sm text-slate-600">
            By selecting Agree and submit, you confirm your answers are accurate, agree to follow the IoT Lab’s rules and code of conduct, and consent to the use of your information to review and administer your membership.
          </p>
          <button aria-describedby="registration-consent" className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white disabled:opacity-60">
            {busy ? 'Submitting…' : 'Agree and submit'}
          </button>
        </fieldset>
      </form>
    </div>
  )
}
