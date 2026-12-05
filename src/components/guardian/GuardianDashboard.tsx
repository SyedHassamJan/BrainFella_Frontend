'use client'

import { useState } from 'react'
import type { AxiosError } from 'axios'
import { HeartHandshake, Lock } from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { useAcceptInvite, useAddObservation, useGuardianObservations, useGuardianOverview, useGuardianPatients } from '@/hooks/useGuardian'
import type { ApiError, GuardianOverview } from '@/types'

const body: React.CSSProperties = { fontFamily: "'DM Sans', sans-serif", color: 'var(--color-dark)', fontSize: '0.95rem' }
const muted: React.CSSProperties = { ...body, color: 'var(--color-text-muted)', fontSize: '0.85rem' }
const heading: React.CSSProperties = { fontFamily: "'Epilogue', sans-serif", fontWeight: 800, color: 'var(--color-dark)' }
const label: React.CSSProperties = {
  fontFamily: "'Epilogue', sans-serif", fontSize: '0.72rem', fontWeight: 800, letterSpacing: '1px',
  textTransform: 'uppercase', color: 'rgba(0,0,0,0.45)', display: 'block', marginBottom: 6,
}
const card: React.CSSProperties = { background: '#fff', borderRadius: 20, padding: 22, border: '1px solid rgba(0,0,0,0.06)' }
const input: React.CSSProperties = { ...body, width: '100%', border: '1.5px solid rgba(0,0,0,0.12)', borderRadius: 12, padding: '10px 12px', background: '#fff', boxSizing: 'border-box' }
const button = (primary = true): React.CSSProperties => ({
  ...heading, fontSize: '0.85rem', border: 'none', borderRadius: 999, padding: '10px 20px', cursor: 'pointer',
  background: primary ? 'var(--color-dark)' : 'rgba(0,0,0,0.06)', color: primary ? '#fff' : 'var(--color-dark)',
})
const row: React.CSSProperties = { borderTop: '1px solid rgba(0,0,0,0.06)', padding: '10px 0' }
const fmt = (iso?: string | null, withTime = false) =>
  iso ? new Date(iso).toLocaleString(undefined, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—'
const errorText = (e: unknown, fallback: string) => (e as AxiosError<ApiError> | null)?.response?.data?.message ?? fallback

const CATEGORIES: { key: string; label: string }[] = [
  { key: 'SLEEP', label: 'Sleep routine' },
  { key: 'DAILY_FUNCTIONING', label: 'Daily functioning (study, meals, self-care)' },
  { key: 'ACTIVITY', label: 'Activity level' },
  { key: 'MOOD_BEHAVIOUR', label: 'Mood or behaviour you could see' },
  { key: 'OTHER', label: 'Something else' },
]

function AcceptInvite() {
  const accept = useAcceptInvite()
  const [code, setCode] = useState('')
  return (
    <div style={card}>
      <span style={label}>Have another invite code?</span>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. AB3D-EF9H" style={{ ...input, maxWidth: 240, letterSpacing: 2, textTransform: 'uppercase' }} />
        <button style={button()} disabled={accept.isPending || code.trim().length < 6} onClick={() => accept.mutate(code.trim(), { onSuccess: () => setCode('') })}>
          {accept.isPending ? 'Checking…' : 'Accept invite'}
        </button>
      </div>
      {accept.error ? <p style={{ ...muted, color: '#be123c', marginTop: 8 }}>{errorText(accept.error, 'That code did not work.')}</p> : null}
      {accept.isSuccess ? <p style={{ ...muted, color: '#047857', marginTop: 8 }}>Done. They now appear in your list.</p> : null}
    </div>
  )
}

function Shared({ o }: { o: GuardianOverview }) {
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {o.checkIns ? (
        <div style={card}>
          <span style={label}>Check-ins, last 14 days</span>
          {o.checkIns.length === 0 ? <p style={muted}>No check-ins in the last two weeks.</p> : null}
          {o.checkIns.map((c) => (
            <div key={c.id} style={row}>
              <p style={body}>
                {fmt(c.loggedAt)} · mood {c.mood} {c.intensity}/10
                {c.energy !== null ? ` · energy ${c.energy}/10` : ''}
                {c.sleepHours !== null ? ` · sleep ${c.sleepHours} h` : ''}
              </p>
            </div>
          ))}
        </div>
      ) : null}
      {o.pathways ? (
        <div style={card}>
          <span style={label}>Support pathway results</span>
          {o.pathways.length === 0 ? <p style={muted}>None yet.</p> : null}
          {o.pathways.map((p) => (
            <div key={p.id} style={row}>
              <p style={{ ...body, fontWeight: 700 }}>
                {p.pathwayName} · {fmt(p.createdAt)} {p.reviewed ? <span style={{ ...muted, color: '#047857' }}>· reviewed by a clinician</span> : null}
              </p>
              <p style={muted}>{p.nextStep.text}</p>
            </div>
          ))}
        </div>
      ) : null}
      {o.activities ? (
        <div style={card}>
          <span style={label}>Self-help activities, last 30 days</span>
          {o.activities.length === 0 ? <p style={muted}>None in the last 30 days.</p> : null}
          {o.activities.map((a) => (
            <p key={a.title} style={{ ...body, padding: '4px 0' }}>{a.title}: {a.entries === 1 ? 'once' : `${a.entries} times`}</p>
          ))}
        </div>
      ) : null}
      {o.appointments ? (
        <div style={card}>
          <span style={label}>Therapy sessions</span>
          {o.appointments.length === 0 ? <p style={muted}>No sessions booked.</p> : null}
          {o.appointments.map((a) => (
            <p key={a.id} style={{ ...body, padding: '4px 0' }}>{fmt(a.scheduledAt, true)} · {a.therapistName} · {a.status.toLowerCase()}</p>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ObservationForm({ patientId }: { patientId: string }) {
  const add = useAddObservation(patientId)
  const [category, setCategory] = useState('SLEEP')
  const [description, setDescription] = useState('')
  const [observedOn, setObservedOn] = useState(() => new Date().toISOString().slice(0, 10))
  const crisis = add.data?.crisisSupport
  return (
    <div style={card}>
      <h3 style={{ ...heading, fontSize: '1.1rem', marginBottom: 6 }}>Record something you noticed</h3>
      <p style={{ ...muted, marginBottom: 12 }}>
        Describe what you could see (for example sleep, meals, study, activity). You cannot know their private thoughts, so please do not guess them.
        Your note is labelled as yours, kept separate from what they report, and they can read it.
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ ...input, maxWidth: 320 }}>
            {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
          <input type="date" value={observedOn} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setObservedOn(e.target.value)} style={{ ...input, maxWidth: 180 }} />
        </div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={2000} placeholder="e.g. Up most of the night three nights in a row, but full of energy in the morning." style={{ ...input, resize: 'vertical' }} />
        {add.error ? <p style={{ ...muted, color: '#be123c' }}>{errorText(add.error, 'Could not save. Your text is still here, please try again.')}</p> : null}
        {crisis ? (
          <div style={{ background: 'rgba(245,158,11,0.1)', borderRadius: 12, padding: 12 }}>
            <p style={{ ...body, fontWeight: 700 }}>Please act now if they may be in danger</p>
            <p style={body}>{crisis}</p>
          </div>
        ) : add.isSuccess ? <p style={{ ...muted, color: '#047857' }}>Saved. Thank you.</p> : null}
        <div>
          <button
            style={button()}
            disabled={add.isPending || description.trim().length < 3}
            onClick={() => add.mutate({ category, description: description.trim(), observedOn }, { onSuccess: () => setDescription('') })}
          >
            {add.isPending ? 'Saving…' : 'Save observation'}
          </button>
        </div>
      </div>
    </div>
  )
}

function MyObservations({ patientId }: { patientId: string }) {
  const q = useGuardianObservations(patientId)
  if (!q.data?.length) return null
  return (
    <div style={card}>
      <span style={label}>Your earlier observations</span>
      {q.data.map((o) => (
        <div key={o.id} style={row}>
          <p style={muted}>{o.categoryLabel} · {fmt(o.observedOn)}</p>
          <p style={{ ...body, whiteSpace: 'pre-wrap' }}>{o.description}</p>
        </div>
      ))}
    </div>
  )
}

function PatientView({ patientId }: { patientId: string }) {
  const q = useGuardianOverview(patientId)
  if (q.isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>
  if (q.error) {
    const status = (q.error as AxiosError).response?.status
    return <p style={{ ...body, color: '#be123c' }}>{status === 403 ? 'They have removed your access.' : 'Could not load this page.'}</p>
  }
  const o = q.data
  if (!o) return null
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ ...card, background: 'rgba(79,70,229,0.04)' }}>
        <p style={body}>{o.note}</p>
        {o.notShared.length ? (
          <p style={{ ...muted, marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
            <Lock size={13} /> Not shared with you: {o.notShared.map((n) => n.label).join(', ')}.
          </p>
        ) : null}
      </div>
      {o.shared.length ? <Shared o={o} /> : <p style={muted}>They have not shared any summaries yet. You can still record what you notice.</p>}
      <ObservationForm patientId={patientId} />
      <MyObservations patientId={patientId} />
    </div>
  )
}

/** The guardian's page: the people who invited them, what they share, and observations. */
export function GuardianDashboard() {
  const q = useGuardianPatients()
  const [selected, setSelected] = useState<string | null>(null)
  if (q.isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner /></div>
  if (q.error) return <p style={{ ...body, color: '#be123c' }}>Could not load your list. Please refresh.</p>
  const list = q.data ?? []
  const current = selected ?? list[0]?.patientId ?? null

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ ...card, background: 'rgba(245,158,11,0.06)' }}>
        <p style={body}>
          <strong>If someone is in danger right now,</strong> call the Umang helpline (0317-4288665) or go to the nearest emergency department.
          BrainHealth does not diagnose anything and is not an emergency service.
        </p>
      </div>
      {list.length === 0 ? (
        <div style={{ ...card, textAlign: 'center' }}>
          <HeartHandshake size={28} />
          <p style={{ ...body, marginTop: 8 }}>No one has linked you yet. Ask them to create an invite code in their BrainHealth app, then enter it below.</p>
        </div>
      ) : (
        <>
          {list.length > 1 ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {list.map((p) => (
                <button key={p.patientId} style={button(p.patientId === current)} onClick={() => setSelected(p.patientId)}>
                  {p.name}
                </button>
              ))}
            </div>
          ) : null}
          {list.filter((p) => p.patientId === current).map((p) => (
            <div key={p.patientId}>
              <h2 style={{ ...heading, fontSize: '1.5rem', marginBottom: 4 }}>{p.name}</h2>
              <p style={{ ...muted, marginBottom: 14 }}>
                {p.relationship ? `You are their ${p.relationship.toLowerCase()}. ` : ''}Linked since {fmt(p.acceptedAt)}.
              </p>
              <PatientView patientId={p.patientId} />
            </div>
          ))}
        </>
      )}
      <AcceptInvite />
    </div>
  )
}
