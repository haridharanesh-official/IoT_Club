import { assessmentKeys, assessmentLabels, isAssessment } from '@/lib/self-assessment'

export default function AssessmentSummary({ assessment }: { assessment: unknown }) {
  if (!isAssessment(assessment)) return <p className="text-sm text-slate-600">No structured assessment recorded.</p>
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {assessmentKeys.map((key) => {
        const value = assessment[key]
        return <div key={key}>
          <dt className="font-semibold">{assessmentLabels[key]}</dt>
          <dd>{Array.isArray(value) ? value.join(', ') : value}</dd>
        </div>
      })}
    </dl>
  )
}
