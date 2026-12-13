import { Suspense } from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { VerifyEmailForm } from '@/components/auth/VerifyEmailForm'
import { ROUTES } from '@/constants/routes'

export const metadata: Metadata = {
  title: 'Confirm your email — BrainHealth',
  description: 'Enter the 6-digit code we emailed you to finish creating your BrainHealth account.',
}

export default function VerifyEmailPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <Link
          href={ROUTES.LOGIN}
          style={{ display: 'inline-flex', color: 'var(--color-text-muted)', fontFamily: "'Epilogue', sans-serif", fontSize: '0.9rem', textDecoration: 'none', marginBottom: 32 }}
        >
          ← Back to sign in
        </Link>
        <h1 style={{ fontFamily: "'Epilogue', sans-serif", fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', fontWeight: 900, letterSpacing: '-1.5px', color: 'var(--color-dark)', marginBottom: 10 }}>
          Check your email
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginBottom: 28 }}>
          We sent you a 6-digit code. Enter it to confirm your email address and finish creating your account.
        </p>
        <div className="auth-card" style={{ padding: '32px', background: '#fff', borderRadius: 24, boxShadow: '0 8px 30px rgba(0,0,0,0.05)' }}>
          <Suspense fallback={null}>
            <VerifyEmailForm />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
