import { type NextRequest, NextResponse } from 'next/server'

/**
 * Older redirect target. The backend now sends the browser to /callback with a
 * one-time `code` (never tokens in the URL); forward just that code there.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (!code) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url))
  }
  const callbackUrl = new URL('/callback', request.url)
  callbackUrl.searchParams.set('code', code)
  return NextResponse.redirect(callbackUrl)
}
