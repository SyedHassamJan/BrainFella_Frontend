'use client'

import { useState } from 'react'
import type { AxiosError } from 'axios'
import { Spinner } from '@/components/ui/Spinner'
import { useAppointmentAction, useTherapistAppointments } from '@/hooks/useTherapistAppointments'
import type { ApiError, AppointmentStatus, TherapistAppointment } from '@/types'

const card: React.CSSProperties = {
  background: '#ffffff', border: '1.5px solid rgba(0,0,0,0.06)', borderRadius: 24, padding: '22px 26px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)',
}
const body: React.CSSProperties = { fontFamily: "'DM Sans', sans-serif", color: 'var(--color-dark)', fontSize: '0.95rem' }
const muted: React.CSSProperties = { ...body, color: 'var(--color-text-muted)', fontSize: '0.85rem' }
const heading: React.CSSProperties = { fontFamily: "'Epilogue', sans-serif", fontWeight: 800, color: 'var(--color-dark)' }
const input: React.CSSProperties = { ...body, width: '100%', border: '1.5px solid rgba(0,0,0,0.12)', borderRadius: 12, padding: '9px 12px' }
const button = (primary = true): React.CSSProperties => ({
  ...heading, fontSize: '0.85rem', border: 'none', borderRadius: 999, padding: '9px 18px', cursor: 'pointer',
  background: primary ? 'var(--color-dark)' : 'rgba(0,0,0,0.06)', color: primary ? '#fff' : 'var(--color-dark)',
})
const STATUS: Record<AppointmentStatus, { text: string; bg: string; fg: string }> = {
  PENDING: { text: 'Waiting for you', bg: 'rgba(217,119,6,0.1)', fg: '#b45309' },
  CONFIRMED: { text: 'Confirmed', bg: 'rgba(22,163,74,0.1)', fg: '#15803d' },
  COMPLETED: { text: 'Completed', bg: 'rgba(0,0,0,0.05)', fg: 'rgba(0,0,0,0.6)' },
  CANCELLED: { text: 'Cancelled', bg: 'rgba(0,0,0,0.05)', fg: 'rgba(0,0,0,0.45)' },
}
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function Appointment({ a }: { a: TherapistAppointment }) {
  const act = useAppointmentAction()
  const [completing, setCompleting] = useState(false)
  const [notes, setNotes] = useState('')
  const [link, setLink] = useState(a.meetingLink ?? '')
  const s = STATUS[a.status]
  const error = (act.error as AxiosError<ApiError> | null)?.response?.data?.message
  return (
    <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', padding: '14px 0', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ ...body, fontWeight: 700 }}>{a.patient.name} · {fmt(a.scheduledAt)} · {a.duration} min · {a.sessionType === 'ONLINE' ? 'Online' : 'In person'}</span>
        <span style={{ ...heading, fontSize: '0.75rem', borderRadius: 999, padding: '3px 10px', background: s.bg, color: s.fg }}>{s.text}</span>
      </div>
      {a.notes ? <p style={muted}>Patient&apos;s note: &ldquo;{a.notes}&rdquo;</p> : null}
      {a.therapistNotes ? <p style={muted}>Your notes: {a.therapistNotes}</p> : null}
      {completing ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <textarea style={{ ...input, minHeight: 70 }} placeholder="Session notes (private to you and the patient's record)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <input style={input} placeholder="Meeting link (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={button()} disabled={act.isPending} onClick={() => act.mutate({ id: a.id, action: 'complete', therapistNotes: notes.trim(), meetingLink: link.trim() }, { onSuccess: () => setCompleting(false) })}>
              Mark completed
            </button>
            <button style={button(false)} onClick={() => setCompleting(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {a.status === 'PENDING' ? <button style={button()} disabled={act.isPending} onClick={() => act.mutate({ id: a.id, action: 'confirm' })}>Confirm</button> : null}
          {a.status === 'CONFIRMED' ? <button style={button()} onClick={() => setCompleting(true)}>Complete…</button> : null}
          {a.status === 'PENDING' || a.status === 'CONFIRMED' ? (
            <button
              style={button(false)}
              disabled={act.isPending}
              onClick={() => { if (window.confirm(`Cancel the session with ${a.patient.name}? They will be notified.`)) act.mutate({ id: a.id, action: 'cancel' }) }}
            >
              Cancel session
            </button>
          ) : null}
        </div>
      )}
      {error ? <p style={{ ...body, color: '#be123c' }}>{Array.isArray(error) ? error.join(', ') : error}</p> : null}
    </div>
  )
}

export function AppointmentsBoard() {
  const q = useTherapistAppointments()
  if (q.isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>
  if (q.error) return <p style={{ ...body, color: '#be123c' }}>Could not load your sessions.</p>
  const all = q.data ?? []
  const open = all.filter((a) => a.status === 'PENDING' || a.status === 'CONFIRMED').sort((x, y) => x.scheduledAt.localeCompare(y.scheduledAt))
  const past = all.filter((a) => a.status === 'COMPLETED' || a.status === 'CANCELLED')
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={card}>
        <h2 style={{ ...heading, fontSize: '1.2rem', marginBottom: 4 }}>Upcoming and requested</h2>
        {open.length ? open.map((a) => <Appointment key={a.id} a={a} />) : <p style={muted}>No open session requests.</p>}
      </div>
      {past.length ? (
        <div style={card}>
          <h2 style={{ ...heading, fontSize: '1.2rem', marginBottom: 4 }}>Past</h2>
          {past.map((a) => <Appointment key={a.id} a={a} />)}
        </div>
      ) : null}
    </div>
  )
}
