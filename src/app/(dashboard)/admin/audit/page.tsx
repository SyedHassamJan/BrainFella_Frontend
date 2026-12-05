import { AuditLogTable } from '@/components/admin/AuditLogTable'
import { AuthGuard } from '@/components/layout/AuthGuard'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Access log — BrainHealth',
  description: 'Who opened or changed whose records.',
}

export default function AdminAuditPage() {
  return (
    <AuthGuard allowedRoles={['ADMIN']}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <h1
            style={{
              fontFamily: "'Epilogue', sans-serif",
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              fontWeight: 900, letterSpacing: '-1.5px',
              color: 'var(--color-dark)', lineHeight: 1, marginBottom: 10,
            }}
          >
            Access log
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontFamily: "'DM Sans', sans-serif", fontSize: '1rem' }}>
            Every time a therapist, guardian or admin opened a patient&apos;s records or changed something. Append-only; refused attempts are included.
          </p>
        </div>
        <AuditLogTable />
      </div>
    </AuthGuard>
  )
}
