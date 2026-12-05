'use client'

import { Spinner } from '@/components/ui/Spinner'
import { useAuditLogs } from '@/hooks/useGuardian'

const cell: React.CSSProperties = {
  fontFamily: "'DM Sans', sans-serif", fontSize: '0.85rem', color: 'var(--color-dark)',
  padding: '10px 12px', borderTop: '1px solid rgba(0,0,0,0.06)', textAlign: 'left', verticalAlign: 'top',
}
const head: React.CSSProperties = {
  ...cell, fontFamily: "'Epilogue', sans-serif", fontSize: '0.72rem', fontWeight: 800, letterSpacing: '1px',
  textTransform: 'uppercase', color: 'rgba(0,0,0,0.45)', borderTop: 'none',
}

export function AuditLogTable() {
  const q = useAuditLogs()
  if (q.isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>
  if (q.error) return <p style={{ ...cell, color: '#be123c', borderTop: 'none' }}>Could not load the access log.</p>
  const rows = q.data ?? []
  if (!rows.length) return <p style={{ ...cell, borderTop: 'none' }}>Nothing recorded yet.</p>
  return (
    <div style={{ background: '#fff', borderRadius: 20, border: '1px solid rgba(0,0,0,0.06)', overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={head}>When</th>
            <th style={head}>Who</th>
            <th style={head}>Action</th>
            <th style={head}>Patient</th>
            <th style={head}>Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={cell}>{new Date(r.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
              <td style={cell}>{r.actorName ?? '—'}<br /><span style={{ color: 'rgba(0,0,0,0.5)' }}>{r.actorRole}</span></td>
              <td style={{ ...cell, fontFamily: 'ui-monospace, monospace', fontSize: '0.78rem' }}>{r.action}</td>
              <td style={cell}>{r.subjectName ?? '—'}</td>
              <td style={{ ...cell, color: r.outcome === 'allowed' ? '#047857' : '#be123c', fontWeight: 700 }}>{r.outcome}{r.statusCode ? ` (${r.statusCode})` : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
