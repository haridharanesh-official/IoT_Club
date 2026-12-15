import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { RegisterAssetForm, RequestAssetForm, ReviewRequestForm } from './equipment-forms'

export default async function EquipmentInventory({ assetCode }: { assetCode?: string }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('role, membership_status').eq('id', user.id).maybeSingle()
  const admin = profile?.role === 'ADMIN' || profile?.role === 'SUPER_ADMIN'
  const staff = admin || profile?.role === 'TEACHER'
  if (!staff && profile?.membership_status !== 'APPROVED') redirect('/membership/status')
  const assetsQuery = supabase.from('lab_inventory_assets').select('asset_code, name, description, in_service')
    .order('name').limit(100)
  const requestsQuery = supabase.from('lab_equipment_requests')
    .select('id, asset_code, starts_on, ends_on, status, purpose, profiles!lab_equipment_requests_student_id_fkey(full_name)')
    .order('created_at', { ascending: false }).limit(100)
  if (assetCode) {
    assetsQuery.eq('asset_code', assetCode)
    requestsQuery.eq('asset_code', assetCode)
  }
  const [assets, requests] = await Promise.all([assetsQuery, requestsQuery])

  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">Lab equipment</h1>
      {assetCode ? <Link href="/lab/inventory" className="text-emerald-800 underline">All equipment</Link>
        : <div className="flex flex-wrap gap-4">
          <Link href="/lab/access" className="text-emerald-800 underline">Lab visits</Link>
          <Link href="/lab/live" className="text-emerald-800 underline">Telemetry Simulator</Link>
        </div>}
    </div>
    {assets.error ? <p role="alert">Equipment inventory could not be loaded.</p>
      : assets.data.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {assets.data.map((asset) => <li key={asset.asset_code} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <Link href={`/lab/assets/${encodeURIComponent(asset.asset_code)}`} className="text-lg font-bold text-emerald-800 underline">{asset.name}</Link>
          <p className="text-sm">{asset.asset_code} · {asset.in_service ? 'In service' : 'Out of service'}</p>
          {asset.description && <p className="break-words text-sm">{asset.description}</p>}
          {!staff && asset.in_service && <RequestAssetForm code={asset.asset_code} />}
        </li>)}
      </ul> : <p className="text-slate-600">{assetCode ? 'This equipment record is unavailable.' : 'No equipment has been registered.'}</p>}
    {admin && !assetCode && <div className="rounded-xl border border-slate-200 bg-white p-4"><RegisterAssetForm /></div>}
    <h2 className="text-xl font-bold">{staff ? 'Booking and checkout requests' : 'My equipment requests'}</h2>
    {requests.error ? <p role="alert">Equipment requests could not be loaded.</p>
      : requests.data.length ? <ul className="grid gap-4 sm:grid-cols-2">
        {requests.data.map((request) => {
          const student = Array.isArray(request.profiles) ? request.profiles[0] : request.profiles
          return <li key={request.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">{request.asset_code} · {request.status.replaceAll('_', ' ')}</p>
            {staff && student?.full_name && <p>{student.full_name}</p>}
            <p className="text-sm">{request.starts_on} through {request.ends_on}</p>
            <p className="break-words text-sm">{request.purpose}</p>
            {staff && <ReviewRequestForm id={request.id} status={request.status} />}
          </li>
        })}
      </ul> : <p className="text-slate-600">No equipment requests.</p>}
  </section>
}
