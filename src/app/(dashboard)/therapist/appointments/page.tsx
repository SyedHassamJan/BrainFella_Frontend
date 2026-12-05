import { AppointmentsBoard } from '@/components/therapist/AppointmentsBoard'
import { AuthGuard } from '@/components/layout/AuthGuard'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sessions — BrainHealth',
  description: 'Confirm, complete or cancel session requests from your patients.',
}

export default function TherapistAppointmentsPage() {
  return (
    <AuthGuard allowedRoles={['THERAPIST']}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <h1
            style={{
              fontFamily: "'Epilogue', sans-serif",
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              fontWeight: 900, letterSpacing: '-1.5px',
              color: 'var(--color-dark)', lineHeight: 1, marginBottom: 10,
            }}
          >
            Sessions
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontFamily: "'DM Sans', sans-serif", fontSize: '1rem' }}>
            Session requests from patients. Confirming a session lets you see that patient&apos;s records.
          </p>
        </div>
        <AppointmentsBoard />
      </div>
    </AuthGuard>
  )
}
