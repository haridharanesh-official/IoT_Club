import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'

const formatDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' })
const idFormat = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export default async function CertificateDirectPage({ params }: { params: Promise<{ certificateId: string }> }) {
  const { certificateId } = await params
  const supabase = await createClient()
  const result = idFormat.test(certificateId)
    ? await supabase.rpc('verify_lab_certificate', { p_certificate: certificateId }).maybeSingle<{
      title: string; provider: string; issued_at: string;
    }>()
    : null
  return <section className="mx-auto max-w-xl space-y-4 px-4 py-10 sm:px-6">
    <h1 className="text-3xl font-bold">Certificate verification</h1>
    {result?.error ? <p role="alert">Certificate verification is temporarily unavailable.</p>
      : result?.data ? <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="font-semibold text-emerald-900">Verified issuance record</p>
        <h2 className="text-xl font-bold">{result.data.title}</h2>
        <p>Issuer {result.data.provider}</p>
        <p>Issued {formatDate.format(new Date(result.data.issued_at))}</p>
      </div> : <p>No verified issuance record matches that ID.</p>}
    <Link href="/verify" className="text-emerald-800 underline">Check another certificate</Link>
  </section>
}
