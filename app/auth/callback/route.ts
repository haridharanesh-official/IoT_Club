import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { resolveUserDestination } from '@/lib/auth/server'

function isSafeRelativeUrl(url: string | null): boolean {
  if (!url) return false
  return url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const origin = request.nextUrl.origin
  const linkUser = request.cookies.get('iot_google_link_uid')?.value
  const linkFailed = () => {
    const response = NextResponse.redirect(new URL('/auth/link-google?error=unavailable', origin))
    response.cookies.set('iot_google_link_uid', '', { maxAge: 0, path: '/auth/callback' })
    return response
  }

  // 1. Check for provider-level errors or cancellations
  const providerError = searchParams.get('error') || searchParams.get('error_description')
  if (providerError) {
    if (linkUser) return linkFailed()
    return NextResponse.redirect(new URL('/login?auth_error=cancelled', origin))
  }

  // 2. Check for exchange code
  const code = searchParams.get('code')
  const flowId = searchParams.get('sb_flow_id')
  const rawNext = searchParams.get('next')

  if (!code) {
    if (linkUser) return linkFailed()
    return NextResponse.redirect(new URL('/login?auth_error=invalid_link', origin))
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined)
    if (error) {
      if (linkUser) return linkFailed()
      return NextResponse.redirect(new URL('/login?auth_error=invalid_link', origin))
    }

    // 3. Determine authoritative server-side destination
    const destination = await resolveUserDestination()
    if (linkUser) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.id !== linkUser || !user.identities?.some(({ provider }) => provider === 'google')) {
        return linkFailed()
      }
      const response = NextResponse.redirect(new URL(destination, origin))
      response.cookies.set('iot_google_link_uid', '', { maxAge: 0, path: '/auth/callback' })
      return response
    }
    if (rawNext === '/auth/link-google' && destination !== '/login') {
      return NextResponse.redirect(new URL('/auth/link-google', origin))
    }

    // 4. If an internal next URL was requested and destination allows it, preserve it
    let target = destination
    if (isSafeRelativeUrl(rawNext)) {
      if (destination === '/dashboard' && rawNext?.startsWith('/dashboard')) {
        target = rawNext
      } else if (destination === '/admin' && rawNext?.startsWith('/admin')) {
        target = rawNext
      } else if (destination === '/teacher' && rawNext?.startsWith('/teacher')) {
        target = rawNext
      }
    }

    return NextResponse.redirect(new URL(target, origin))
  } catch {
    if (linkUser) return linkFailed()
    return NextResponse.redirect(new URL('/login?auth_error=unavailable', origin))
  }
}
