import { redirect } from 'next/navigation'

export default function RecruitmentAdminPage() {
  redirect('/admin/membership?status=PENDING')
}
