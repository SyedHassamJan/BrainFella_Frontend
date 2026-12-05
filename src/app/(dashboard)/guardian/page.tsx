import { GuardianDashboard } from '@/components/guardian/GuardianDashboard'
import { AuthGuard } from '@/components/layout/AuthGuard'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Guardian — BrainHealth',
  description: 'What the person who invited you chose to share, and the changes you have noticed.',
}

export default function GuardianPage() {
  return (
    <AuthGuard allowedRoles={['GUARDIAN']}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <h1
            style={{
              fontFamily: "'Epilogue', sans-serif",
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              fontWeight: 900, letterSpacing: '-1.5px',
              color: 'var(--color-dark)', lineHeight: 1, marginBottom: 10,
            }}
          >
            Guardian
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontFamily: "'DM Sans', sans-serif", fontSize: '1rem' }}>
            You see only what they chose to share. Your observations are kept separate and labelled as yours.
          </p>
        </div>
        <GuardianDashboard />
      </div>
    </AuthGuard>
  )
}
