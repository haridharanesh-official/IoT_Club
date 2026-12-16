'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import DepartmentCombobox from '@/components/recruitment/DepartmentCombobox'
import { normalizeDepartment } from '@/lib/departments'

type PersonalSettings = {
  name: string
  mobile: string | null
  picture: string | null
  degree: string | null
  department: string | null
  semester: number | null
  section: string | null
  batch: string | null
  showNotifications: boolean
}

export default function PersonalSettingsForm({ initial }: { initial: PersonalSettings }) {
  const router = useRouter()
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const control = 'mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3'

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const form = new FormData(event.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '').trim()
    const name = get('name')
    const picture = get('picture')
    const mobile = get('mobile')
    const departmentInput = String(form.get('department') ?? '')
    const departmentChanged = departmentInput !== (initial.department ?? '')
    const department = departmentChanged ? normalizeDepartment(departmentInput) : null
    if (departmentChanged && !department) {
      setNotice('Enter a valid department name of up to 120 characters.')
      return
    }
    if (!name || (mobile && !/^[0-9+() -]{7,20}$/.test(mobile)) ||
      (picture && !/^https:\/\/[A-Za-z0-9.-]+(?:\/\S*)?$/.test(picture))) {
      setNotice('Check your name, phone number, and HTTPS picture link.')
      return
    }
    submitting.current = true
    setBusy(true)
    setNotice('')
    try {
      const { error } = await createClient().rpc('update_student_personal_settings', {
        p_full_name: name, p_mobile_number: mobile, p_picture_url: picture,
        p_degree: get('degree'), p_semester: get('semester') ? Number(get('semester')) : null,
        p_section: get('section'), p_batch: get('batch'),
        p_show_notifications: form.has('showNotifications'),
        p_department: department,
      })
      if (error) {
        setNotice('Settings could not be saved. Check your details and try again.')
        return
      }
      setNotice('Personal settings saved.')
      void fetch('/api/internal/google-sheets/sync/self', { method: 'POST', keepalive: true }).catch(() => {})
      router.refresh()
    } catch {
      setNotice('Settings could not be saved. Check your connection and try again.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return <form onSubmit={save} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
    <fieldset disabled={busy} className="space-y-4">
      <legend className="text-lg font-bold">Personal and academic details</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Full name<input name="name" autoComplete="name" required maxLength={160} defaultValue={initial.name} className={control} /></label>
        <label>Mobile number<input name="mobile" type="tel" autoComplete="tel" maxLength={20} defaultValue={initial.mobile ?? ''} className={control} /></label>
        <label className="sm:col-span-2">Profile picture URL<input name="picture" type="url" placeholder="https://" maxLength={1024} defaultValue={initial.picture ?? ''} className={control} /></label>
        <label>Degree or programme<input name="degree" maxLength={120} defaultValue={initial.degree ?? ''} className={control} /></label>
        <DepartmentCombobox key={initial.department} initialValue={initial.department ?? ''} className={control} required={false} />
        <label>Semester<select name="semester" defaultValue={initial.semester ?? ''} className={control}>
          <option value="">Select semester</option>
          {Array.from({ length: 12 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
        </select></label>
        <label>Section<input name="section" maxLength={40} defaultValue={initial.section ?? ''} className={control} /></label>
        <label>Batch<input name="batch" maxLength={30} defaultValue={initial.batch ?? ''} className={control} /></label>
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="showNotifications" defaultChecked={initial.showNotifications} />
        Show recent notifications on my dashboard
      </label>
      <button className="min-h-11 rounded-lg bg-emerald-700 px-4 font-semibold text-white">
        {busy ? 'Saving…' : 'Save personal settings'}
      </button>
      {notice && <p role="status">{notice}</p>}
    </fieldset>
  </form>
}
