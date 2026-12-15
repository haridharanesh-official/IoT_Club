'use client'

import { assessmentKeys, assessmentLabels, assessmentOptions, type Assessment } from '@/lib/self-assessment'

export default function SelfAssessment({ value, onChange }: {
  value: Assessment
  onChange: (assessment: Assessment) => void
}) {
  return (
    <section aria-label="Self Assessment" className="space-y-5">
      <h2 className="text-xl font-bold">Self Assessment</h2>
      <p className="text-sm text-slate-600">Beginners are welcome. Your answers help us match you with learning opportunities.</p>
      {assessmentKeys.map((key) => {
        const current = value[key]
        const multiple = Array.isArray(current)
        return (
          <fieldset key={key}>
            <legend className="mb-2 text-sm font-semibold">{assessmentLabels[key]}{multiple && ' (select all that apply)'}</legend>
            <div className="flex flex-wrap gap-2">
              {assessmentOptions[key].map((option) => {
                const checked = Array.isArray(current) ? current.includes(option) : current === option
                return (
                  <label key={option} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${checked ? 'border-emerald-700 bg-emerald-100 text-emerald-950' : 'border-slate-300 bg-white'}`}>
                    <input type={multiple ? 'checkbox' : 'radio'} name={key} checked={checked}
                      required={!multiple} className="accent-emerald-700"
                      onChange={() => {
                        const next = Array.isArray(current)
                          ? checked ? current.filter((item) => item !== option)
                            : option === 'None yet' ? [option] : [...current.filter((item) => item !== 'None yet'), option]
                          : option
                        onChange({ ...value, [key]: next })
                      }} />
                    {option}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </section>
  )
}
