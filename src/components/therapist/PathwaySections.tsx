'use client'

import { useState } from 'react'
import { AlertTriangle, Plus, Trash2 } from 'lucide-react'
import type { AxiosError } from 'axios'
import { Spinner } from '@/components/ui/Spinner'
import {
  usePatientActivities,
  usePatientErpPlans,
  usePatientPathways,
  usePatientPathwaySummary,
  usePatientGuardianObservations,
  useReviewPathwaySummary,
  useSaveErpPlan,
  type ErpPlanInput,
} from '@/hooks/useTherapistPatients'
import type { ApiError, ErpPlan, ErpStep, GuardianObservation, NextStepCode, PathwaySummary } from '@/types'

const body: React.CSSProperties = { fontFamily: "'DM Sans', sans-serif", color: 'var(--color-dark)', fontSize: '0.95rem' }
const muted: React.CSSProperties = { ...body, color: 'var(--color-text-muted)', fontSize: '0.85rem' }
const heading: React.CSSProperties = { fontFamily: "'Epilogue', sans-serif", fontWeight: 800, color: 'var(--color-dark)' }
const label: React.CSSProperties = {
  fontFamily: "'Epilogue', sans-serif", fontSize: '0.72rem', fontWeight: 800, letterSpacing: '1px',
  textTransform: 'uppercase', color: 'rgba(0,0,0,0.45)', display: 'block', marginBottom: 6,
}
const pill = (bg: string, fg: string): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: 5, background: bg, color: fg, borderRadius: 999,
  padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800, fontFamily: "'Epilogue', sans-serif",
})
const row: React.CSSProperties = { borderTop: '1px solid rgba(0,0,0,0.06)', padding: '12px 0' }
const input: React.CSSProperties = {
  ...body, width: '100%', border: '1.5px solid rgba(0,0,0,0.12)', borderRadius: 12, padding: '10px 12px', background: '#fff',
}
const button = (primary = true): React.CSSProperties => ({
  ...heading, fontSize: '0.85rem', border: 'none', borderRadius: 999, padding: '9px 18px', cursor: 'pointer',
  background: primary ? 'var(--color-dark)' : 'rgba(0,0,0,0.06)', color: primary ? '#fff' : 'var(--color-dark)',
})

const fmt = (iso?: string | null, withTime = true) =>
  iso ? new Date(iso).toLocaleString(undefined, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—'

const NEXT_STEP: Record<NextStepCode, { text: string; bg: string; fg: string }> = {
  urgent_support: { text: 'Urgent support shown', bg: 'rgba(190,18,60,0.08)', fg: '#be123c' },
  prompt_assessment: { text: 'Prompt assessment suggested', bg: 'rgba(217,119,6,0.1)', fg: '#b45309' },
  routine_assessment: { text: 'Assessment may help', bg: 'rgba(79,70,229,0.08)', fg: '#4338ca' },
  information: { text: 'Information only', bg: 'rgba(0,0,0,0.05)', fg: 'rgba(0,0,0,0.6)' },
}
const PATHWAY_NAME = { OCD: 'OCD-related', BIPOLAR: 'Bipolar-related', PSYCHOSIS: 'Psychosis-related' } as const

function Loading() {
  return <div style={{ display: 'flex', justifyContent: 'center', padding: 30 }}><Spinner /></div>
}
function LoadError({ error }: { error: unknown }) {
  const status = (error as AxiosError | null)?.response?.status
  return <p style={{ ...body, color: '#be123c' }}>{status === 403 ? 'This patient no longer shares their records with you.' : 'Could not load this section.'}</p>
}
function CrisisPill() {
  return <span style={pill('rgba(190,18,60,0.08)', '#be123c')}><AlertTriangle size={12} /> Crisis flag</span>
}

// ---------------------------------------------------------------- Pathways

/** Clinician review: mark the summary reviewed, with an optional note the patient will see. */
function ReviewBox({ s, patientId }: { s: PathwaySummary; patientId: string }) {
  const review = useReviewPathwaySummary(patientId)
  const [note, setNote] = useState(s.clinicianReview?.note ?? '')
  const r = s.clinicianReview
  const reviewed = r?.status === 'REVIEWED'
  return (
    <div style={{ background: reviewed ? 'rgba(16,185,129,0.06)' : 'rgba(79,70,229,0.05)', borderRadius: 12, padding: 12, display: 'grid', gap: 8 }}>
      <span style={label}>Clinician review</span>
      {reviewed ? (
        <p style={body}>
          Reviewed by {r?.reviewerName ?? 'a clinician'} · {fmt(r?.reviewedAt)}
          {r?.note ? <><br /><span style={muted}>&ldquo;{r.note}&rdquo;</span></> : null}
        </p>
      ) : (
        <p style={muted}>Pending. Marking it reviewed tells the patient a professional has read it; your note is shown to them.</p>
      )}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
        rows={2}
        placeholder="Note for the patient and the record (optional), e.g. Discussed in session; follow-up booked."
        style={{ ...input, resize: 'vertical' }}
      />
      {review.error ? <p style={{ ...muted, color: '#be123c' }}>{(review.error as AxiosError<ApiError>).response?.data?.message ?? 'Could not save the review.'}</p> : null}
      <div>
        <button style={button()} disabled={review.isPending} onClick={() => review.mutate({ id: s.id, note: note.trim() })}>
          {review.isPending ? 'Saving…' : reviewed ? 'Update review' : 'Mark as reviewed'}
        </button>
      </div>
    </div>
  )
}

function ObservationRows({ items }: { items: GuardianObservation[] }) {
  return (
    <>
      {items.map((o) => (
        <div key={o.id} style={{ padding: '6px 0' }}>
          <p style={muted}>
            {o.categoryLabel} · {fmt(o.observedOn, false)} · {o.guardianName}{o.relationship ? ` (${o.relationship})` : ''} {o.isCrisis ? <CrisisPill /> : null}
          </p>
          <p style={{ ...body, whiteSpace: 'pre-wrap' }}>{o.description}</p>
        </div>
      ))}
    </>
  )
}

function SummaryView({ s, patientId }: { s: PathwaySummary; patientId: string }) {
  return (
    <div style={{ display: 'grid', gap: 14, background: 'rgba(0,0,0,0.02)', borderRadius: 16, padding: 16, marginTop: 10 }}>
      <p style={muted}>{s.disclaimer}</p>
      <ReviewBox key={s.id + (s.clinicianReview?.reviewedAt ?? '')} s={s} patientId={patientId} />
      <div>
        <span style={label}>Next step shown to the patient</span>
        <p style={body}>{s.nextStep.text}</p>
        <p style={{ ...muted, marginTop: 4 }}>{s.safety.message}</p>
      </div>
      <div>
        <span style={label}>{s.patientReport.source === 'PATIENT_ASSISTED_ENTRY' ? 'Patient answers, entered with help (assisted entry)' : 'Patient-reported answers'}</span>
        {s.patientReport.note ? <p style={muted}>{s.patientReport.note}</p> : null}
        {s.patientReport.answers.map((a) => (
          <div key={a.questionId} style={{ padding: '6px 0' }}>
            <p style={muted}>{a.question}</p>
            {a.skipped ? <p style={{ ...muted, fontStyle: 'italic' }}>Skipped</p> : null}
            {a.choice ? <p style={{ ...body, fontWeight: 700 }}>{a.choice}</p> : null}
            {a.text ? <p style={{ ...body, whiteSpace: 'pre-wrap' }}>&ldquo;{a.text}&rdquo;</p> : null}
            {a.text && a.inputMode === 'voice' ? <p style={muted}>Dictated, then checked by the patient</p> : null}
          </div>
        ))}
      </div>
      <div>
        {s.questionnaire.notIncluded ? (
          <>
            <span style={label}>Questionnaire</span>
            <p style={body}>{s.questionnaire.note ?? 'No validated questionnaire is part of this pathway yet.'}</p>
          </>
        ) : (
          <>
            <span style={label}>
              Questionnaire ({s.questionnaire.instrument}, {s.questionnaire.source === 'PATIENT_ASSISTED_ENTRY' ? 'assisted entry' : 'patient-reported'})
            </span>
            <p style={body}>{s.questionnaire.missing ? 'Not taken yet.' : `${s.questionnaire.result} · score ${s.questionnaire.score} · ${fmt(s.questionnaire.takenAt, false)}`}</p>
          </>
        )}
        {s.otherQuestionnaires?.map((o) => (
          <p key={o.type} style={body}>
            {o.instrument} ({o.source === 'PATIENT_ASSISTED_ENTRY' ? 'assisted entry' : 'patient-reported'}): {o.result} · score {o.score} · {fmt(o.takenAt, false)}
          </p>
        ))}
      </div>
      <div>
        <span style={label}>Tracking, last {s.tracking.days} days (patient-reported)</span>
        {s.tracking.kind === 'activities' ? (
          <p style={body}>{s.tracking.activities.map((a) => `${a.title}: ${a.entries}`).join(' · ')}</p>
        ) : (
          <p style={body}>
            {s.tracking.checkIns} check-ins · average sleep {s.tracking.averageSleepHours ?? '—'} h · shortest {s.tracking.shortestSleepHours ?? '—'} h ·{' '}
            {s.tracking.nightsUnder5Hours} nights under 5 h · average energy {s.tracking.averageEnergy ?? '—'}/10
          </p>
        )}
      </div>
      <div>
        <span style={label}>Guardian observations, last {s.guardianObservations?.days ?? 30} days (guardian-reported)</span>
        {s.guardianObservations?.items?.length ? <ObservationRows items={s.guardianObservations.items} /> : <p style={muted}>{s.guardianObservations?.note ?? 'None.'}</p>}
      </div>
      <div>
        <span style={label}>Limitations</span>
        {s.limitations.map((l) => <p key={l} style={muted}>• {l}</p>)}
      </div>
    </div>
  )
}

/** Everything the patient's guardian has recorded (observable changes only; labelled guardian-reported). */
function GuardianObservationsBlock({ patientId }: { patientId: string }) {
  const q = usePatientGuardianObservations(patientId)
  if (!q.data?.length) return null
  return (
    <div style={{ marginTop: 18 }}>
      <span style={label}>Guardian observations (guardian-reported, not verified symptoms)</span>
      <ObservationRows items={q.data} />
    </div>
  )
}

export function PathwaySection({ patientId }: { patientId: string }) {
  const q = usePatientPathways(patientId)
  const [open, setOpen] = useState<string | null>(null)
  const summary = usePatientPathwaySummary(patientId, open)
  if (q.isLoading) return <Loading />
  if (q.error) return <LoadError error={q.error} />
  if (!q.data?.length) return <><p style={muted}>No guided-question sessions yet.</p><GuardianObservationsBlock patientId={patientId} /></>
  return (
    <div>
      <p style={{ ...muted, marginBottom: 8 }}>
        Fixed guided questions for OCD-, bipolar- and psychosis-related concerns, routed by transparent rules. Screening support, not a diagnosis; no probability is calculated.
      </p>
      {q.data.map((a) => {
        const ns = NEXT_STEP[a.nextStep]
        return (
          <div key={a.id} style={row}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ ...body, fontWeight: 700 }}>{PATHWAY_NAME[a.pathway]} · {fmt(a.createdAt)}</span>
              <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {a.safetyFlag ? <CrisisPill /> : null}
                {a.reviewStatus === 'REVIEWED' ? <span style={pill('rgba(16,185,129,0.1)', '#047857')}>Reviewed</span> : null}
                <span style={pill(ns.bg, ns.fg)}>{ns.text}</span>
                <button style={button(false)} onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? 'Hide' : 'View summary'}</button>
              </span>
            </div>
            {open === a.id ? (summary.isLoading ? <Loading /> : summary.error ? <LoadError error={summary.error} /> : summary.data ? <SummaryView s={summary.data} patientId={patientId} /> : null) : null}
          </div>
        )
      })}
      <GuardianObservationsBlock patientId={patientId} />
    </div>
  )
}

// ---------------------------------------------------------------- Activities

export function ActivitySection({ patientId }: { patientId: string }) {
  const q = usePatientActivities(patientId)
  if (q.isLoading) return <Loading />
  if (q.error) return <LoadError error={q.error} />
  if (!q.data?.length) return <p style={muted}>No self-help activities filled in yet.</p>
  return (
    <div>
      {q.data.map((e) => (
        <div key={e.id} style={row}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ ...body, fontWeight: 700 }}>{e.exercise.title}</span>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {e.isCrisis ? <CrisisPill /> : null}
              <span style={muted}>{fmt(e.createdAt)}</span>
            </span>
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {(e.exercise.fields ?? []).filter((f) => e.answers[f.key] !== undefined).map((f) => {
              const v = e.answers[f.key]
              return (
                <div key={f.key}>
                  <span style={{ ...muted, fontSize: '0.78rem' }}>{f.label}</span>
                  <p style={{ ...body, whiteSpace: 'pre-wrap' }}>
                    {Array.isArray(v) ? v.join(' · ') : f.kind === 'scale' ? `${v} / ${f.max ?? 10}` : String(v)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- ERP

const emptyStep = (): ErpStep => ({ description: '', expectedDistress: 3 })

function ErpEditor({ patientId, plan, onDone }: { patientId: string; plan?: ErpPlan; onDone: () => void }) {
  const save = useSaveErpPlan(patientId)
  const [title, setTitle] = useState(plan?.title ?? '')
  const [instructions, setInstructions] = useState(plan?.instructions ?? '')
  const [steps, setSteps] = useState<ErpStep[]>(plan?.steps.length ? plan.steps : [emptyStep()])
  const [isActive, setIsActive] = useState(plan?.isActive ?? true)
  const valid = title.trim().length >= 3 && steps.length > 0 && steps.every((s) => s.description.trim().length >= 3)
  const error = (save.error as AxiosError<ApiError> | null)?.response?.data?.message

  const submit = () => {
    const input: ErpPlanInput = {
      title: title.trim(),
      instructions: instructions.trim() || undefined,
      steps: steps.map((s) => ({ description: s.description.trim(), expectedDistress: s.expectedDistress })),
      isActive,
    }
    save.mutate({ planId: plan?.id, input }, { onSuccess: onDone })
  }

  return (
    <div style={{ display: 'grid', gap: 12, background: 'rgba(0,0,0,0.02)', borderRadius: 16, padding: 16 }}>
      <label><span style={label}>Plan title</span><input style={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Checking the front door" /></label>
      <label><span style={label}>Instructions for the patient</span>
        <textarea style={{ ...input, minHeight: 80 }} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="How often to practise, what to do with urges, when to stop." />
      </label>
      <div>
        <span style={label}>Exposure steps (easiest first)</span>
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <span style={{ ...heading, width: 22 }}>{i + 1}</span>
            <input style={{ ...input, flex: 1 }} value={s.description} placeholder="What the patient will do, without the ritual"
              onChange={(e) => setSteps(steps.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
            <label style={{ ...muted, display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              Expected distress
              <select style={{ ...input, width: 70 }} value={s.expectedDistress}
                onChange={(e) => setSteps(steps.map((x, j) => (j === i ? { ...x, expectedDistress: Number(e.target.value) } : x)))}>
                {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            {steps.length > 1 ? (
              <button aria-label={`Remove step ${i + 1}`} style={{ ...button(false), padding: 8 }} onClick={() => setSteps(steps.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            ) : null}
          </div>
        ))}
        {steps.length < 15 ? <button style={button(false)} onClick={() => setSteps([...steps, emptyStep()])}><Plus size={13} /> Add step</button> : null}
      </div>
      {plan ? (
        <label style={{ ...body, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active (shown to the patient)
        </label>
      ) : null}
      {error ? <p style={{ ...body, color: '#be123c' }}>{Array.isArray(error) ? error.join(', ') : error}</p> : null}
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={{ ...button(), opacity: valid && !save.isPending ? 1 : 0.5 }} disabled={!valid || save.isPending} onClick={submit}>
          {save.isPending ? 'Saving…' : plan ? 'Save changes' : 'Create plan'}
        </button>
        <button style={button(false)} onClick={onDone}>Cancel</button>
      </div>
    </div>
  )
}

export function ErpSection({ patientId }: { patientId: string }) {
  const q = usePatientErpPlans(patientId)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  if (q.isLoading) return <Loading />
  if (q.error) return <LoadError error={q.error} />
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p style={muted}>
        Exposure and response prevention plans are written by you. BrainHealth never designs exposure tasks; the patient sees your steps and records their practice and distress.
      </p>
      {editing === 'new' ? <ErpEditor patientId={patientId} onDone={() => setEditing(null)} /> : <div><button style={button()} onClick={() => setEditing('new')}><Plus size={13} /> New ERP plan</button></div>}
      {!q.data?.length && editing !== 'new' ? <p style={muted}>No plans yet.</p> : null}
      {q.data?.map((p) =>
        editing === p.id ? (
          <ErpEditor key={p.id} patientId={patientId} plan={p} onDone={() => setEditing(null)} />
        ) : (
          <div key={p.id} style={row}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ ...body, fontWeight: 700 }}>{p.title}{p.isActive ? '' : ' (paused)'}</span>
              <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={muted}>by {p.therapist.name} · updated {fmt(p.updatedAt, false)}</span>
                <button style={button(false)} onClick={() => setEditing(p.id)}>Edit</button>
              </span>
            </div>
            {p.instructions ? <p style={{ ...muted, margin: '6px 0' }}>{p.instructions}</p> : null}
            <ol style={{ margin: '8px 0 0 20px', display: 'grid', gap: 6 }}>
              {p.steps.map((s, i) => {
                const practice = p.progress.filter((x) => x.stepIndex === i)
                return (
                  <li key={i} style={body}>
                    {s.description} <span style={muted}>(expected {s.expectedDistress}/10)</span>
                    {practice.length ? (
                      <div style={{ ...muted, marginTop: 2 }}>
                        Practised {practice.length}× · distress before → after: {practice.slice(0, 5).map((x) => `${x.distressBefore}→${x.distressAfter}`).join(', ')}
                        {practice.some((x) => x.isCrisis) ? <> · <CrisisPill /></> : null}
                        {practice.filter((x) => x.note).slice(0, 2).map((x) => <div key={x.id}>&ldquo;{x.note}&rdquo; ({fmt(x.createdAt, false)})</div>)}
                      </div>
                    ) : <div style={muted}>Not practised yet.</div>}
                  </li>
                )
              })}
            </ol>
          </div>
        ),
      )}
    </div>
  )
}
