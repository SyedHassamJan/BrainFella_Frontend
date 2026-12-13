'use client'

import { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import { Spinner } from '@/components/ui/Spinner'
import { ROUTES } from '@/constants/routes'
import api from '@/lib/api'
import type { AuthResponse } from '@/types'

/**
 * One exchange per code: the code works once, and React may run the effect
 * twice in development, so a second run reuses the first request.
 */
const exchanges = new Map<string, Promise<AuthResponse>>()
function exchange(code: string) {
  let p = exchanges.get(code)
  if (!p) {
    p = api.post<AuthResponse>('/auth/google/exchange', { code }).then((r) => r.data)
    exchanges.set(code, p)
  }
  return p
}

function OAuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setUser, setAccessToken, setRefreshToken } = useAuthStore()

  useEffect(() => {
    // The API sends a one-time code (never tokens in the URL); swap it for a session once.
    const code = searchParams.get('code')
    if (!code) {
      router.replace(`${ROUTES.LOGIN}?error=oauth_failed`)
      return
    }
    let cancelled = false
    exchange(code)
      .then((data) => {
        if (cancelled) return
        setAccessToken(data.accessToken)
        setRefreshToken(data.refreshToken)
        setUser({
          id: data.id,
          name: data.name ?? 'User',
          role: data.role,
          email: '',
          isActive: true,
          createdAt: new Date().toISOString(),
        })
        if (data.role === 'THERAPIST') router.replace(ROUTES.NOTIFICATIONS)
        else if (data.role === 'GUARDIAN') router.replace(ROUTES.GUARDIAN)
        else router.replace(ROUTES.JOURNAL)
      })
      .catch(() => {
        if (!cancelled) router.replace(`${ROUTES.LOGIN}?error=oauth_failed`)
      })
    return () => {
      cancelled = true
    }
  }, [searchParams, router, setUser, setAccessToken, setRefreshToken])

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 16,
      background: 'var(--color-bg)'
    }}>
      <Spinner size="lg" />
      <p style={{
        color: 'var(--color-text-muted)',
        fontFamily: "'Epilogue', sans-serif", fontWeight: 600
      }}>
        Signing you in with Google...
      </p>
    </div>
  )
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 16,
        background: 'var(--color-bg)'
      }}>
        <Spinner size="lg" />
      </div>
    }>
      <OAuthCallbackContent />
    </Suspense>
  )
}
