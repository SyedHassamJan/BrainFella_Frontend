'use client'

import { useState } from 'react'
import type { AxiosError } from 'axios'
import { Spinner } from '@/components/ui/Spinner'
import { usePatientSuggestions, useRecommendationRules, useReviewSuggestion } from '@/hooks/useTherapistPatients'
import type { ApiError, ExerciseSuggestionRecord } from '@/types'

const body: React.CSSProperties = { fontFamily: "'DM Sans', sans-serif", color: 'var(--color-dark)', fontSize: '0.95rem' }
const muted: React.CSSProperties = { ...body, color: 'var(--color-text-muted)', fontSize: '0.85rem' }
const label: React.CSSProperties = {
  fontFamily: "'Epilogue', sans-serif", fontSize: '0.72rem', fontWeight: 800, letterSpacing: '1px',
  textTransform: 'uppercase', color: 'rgba(0,0,0,0.45)', display: 'block', marginBottom: 6,
}
const pill = (bg: string, fg: string): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', background: bg, color: fg, borderRadius: 999,
  padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800, fontFamily: "'Epilogue', sans-serif",
})
const input: React.CSSProperties = {
  width: '100%', background: 'rgba(0,0,0,0.02)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: 10,
  padding: '9px 12px', fontFamily: "'DM Sans', sans-serif", fontSize: '0.9rem', boxSizing: 'border-box', resize: 'vertical',
}
const button = (primary = true): React.CSSProperties => ({
  background: primary ? 'var(--color-dark)' : 'transparent', color: primary ? '#fff' : 'var(--color-dark)',
  border: primary ? 'none' : '1px solid rgba(0,0,0,0.15)', borderRadius: 10, padding: '8px 14px',
  fontFamily: "'Epilogue', sans-serif", fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
})
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')

const STATUS = {
  PENDING: { text: 'Awaiting your review', bg: 'rgba(79,70,229,0.1)', fg: '#4338ca' },
  APPROPRIATE: { text: 'Appropriate', bg: 'rgba(16,185,129,0.12)', fg: '#047857' },
  NOT_APPROPRIATE: { text: 'Not appropriate (hidden from patient)', bg: 'rgba(0,0,0,0.06)', fg: 'rgba(0,0,0,0.6)' },
} as const

/**
 * Exercises suggested to the patient by fixed rules from their own answers.
 * The clinician checks each one: "appropriate" tells the patient a professional
 * agreed (with an optional note); "not appropriate" hides it from them.
 */
export function SuggestionsSection({ patientId }: { patientId: string }) {
  const q = usePatientSuggestions(patientId)
  if (q.isLoading) return <div style={{ padding: 24, display: 'flex', justifyContent: 'center' }}><Spinner /></div>
  if (q.error) {
    const msg = (q.error as AxiosError<ApiError>).response?.data?.message
    return <p style={{ ...muted, color: '#be123c' }}>{msg ?? 'Could not load the suggestions.'}</p>
  }
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <p style={muted}>
        Self-help exercises suggested by transparent rules from the patient&apos;s latest questionnaires, guided questions and
        sleep check-ins (last 30 days). Not a treatment plan. Please check whether each one fits this patient.
      </p>
      {!q.data?.length ? <p style={muted}>No suggestions at the moment.</p> : q.data.map((s) => <SuggestionRow key={s.id} s={s} patientId={patientId} />)}
      <RulesTable />
    </div>
  )
}

function SuggestionRow({ s, patientId }: { s: ExerciseSuggestionRecord; patientId: string }) {
  const review = useReviewSuggestion(patientId)
  const [note, setNote] = useState(s.reviewNote ?? '')
  const st = STATUS[s.reviewStatus]
  return (
    <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 12, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <strong style={body}>{s.exercise.title}</strong>
        <span style={pill(st.bg, st.fg)}>{st.text}</span>
      </div>
      <div>
        <span style={label}>Why (rules: {s.ruleIds.join(', ')})</span>
        {s.reasons.map((r) => <p key={r} style={muted}>• {r}</p>)}
      </div>
      {s.reviewedAt ? (
        <p style={muted}>
          Reviewed by {s.reviewerName ?? 'a clinician'} · {fmt(s.reviewedAt)}
          {s.reviewNote ? <> · &ldquo;{s.reviewNote}&rdquo;</> : null}
        </p>
      ) : null}
      <textarea
        rows={2}
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional). Shown to the patient only if you mark it appropriate."
        style={input}
      />
      {review.error ? <p style={{ ...muted, color: '#be123c' }}>{(review.error as AxiosError<ApiError>).response?.data?.message ?? 'Could not save the review.'}</p> : null}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={button()} disabled={review.isPending} onClick={() => review.mutate({ id: s.id, decision: 'APPROPRIATE', note: note.trim() })}>
          Appropriate
        </button>
        <button style={button(false)} disabled={review.isPending} onClick={() => review.mutate({ id: s.id, decision: 'NOT_APPROPRIATE', note: note.trim() })}>
          Not appropriate
        </button>
      </div>
    </div>
  )
}

/** The whole rule table, so the mapping itself can be reviewed. */
function RulesTable() {
  const rules = useRecommendationRules()
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: 12 }}>
      <button style={button(false)} onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'Show'} how suggestions are chosen</button>
      {open ? (
        rules.isLoading ? <Spinner /> : rules.error ? <p style={muted}>Could not load the rules.</p> : (
          <table style={{ width: '100%', marginTop: 12, borderCollapse: 'collapse', ...muted }}>
            <thead>
              <tr><th style={{ textAlign: 'left', padding: 6 }}>Rule</th><th style={{ textAlign: 'left', padding: 6 }}>When</th><th style={{ textAlign: 'left', padding: 6 }}>Suggests</th></tr>
            </thead>
            <tbody>
              {rules.data?.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                  <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{r.id}</td>
                  <td style={{ padding: 6 }}>{r.when}</td>
                  <td style={{ padding: 6 }}>{r.suggests.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : null}
    </div>
  )
}
