'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import api from '@/lib/api'
import { ROUTES } from '@/constants/routes'
import { resetPasswordSchema } from '@/schemas/resetPasswordSchema'
import type { ApiError } from '@/types'

const input: React.CSSProperties = {
  width: '100%', background: 'rgba(0,0,0,0.02)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: 12,
  padding: '13px 16px', color: 'var(--color-dark)', fontFamily: "'DM Sans', sans-serif", fontSize: '0.95rem', boxSizing: 'border-box',
}
const label: React.CSSProperties = { display: 'block', fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-dark)', marginBottom: 7, fontFamily: "'Epilogue', sans-serif" }
const button: React.CSSProperties = {
  width: '100%', background: 'var(--color-dark)', color: '#fff', border: 'none', borderRadius: 12, padding: 15,
  fontFamily: "'Epilogue', sans-serif", fontWeight: 800, fontSize: '1rem', cursor: 'pointer',
}
const note: React.CSSProperties = { fontSize: '0.88rem', color: 'var(--color-text-muted)', fontFamily: "'DM Sans', sans-serif", lineHeight: 1.45 }
const errorText: React.CSSProperties = { fontSize: '0.82rem', color: '#be123c', fontFamily: "'DM Sans', sans-serif" }

function message(err: unknown): string {
  const e = err as AxiosError<ApiError> | null
  const m = e?.response?.data?.message
  return (Array.isArray(m) ? m[0] : m) ?? e?.message ?? 'Something went wrong. Please try again.'
}

/** Step 1: email → 6-digit code by email. Step 2: code + new password. Same reply whether or not the account exists. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const request = useMutation({
    mutationFn: async (to: string) => (await api.post<{ message: string }>('/auth/forgot-password', { email: to.trim().toLowerCase() })).data,
    onSuccess: (_d, to) => setSentTo(to),
  })
  const reset = useMutation({
    mutationFn: async () =>
      (await api.post<{ message: string }>('/auth/reset-password', { email: sentTo!.trim().toLowerCase(), code: code.trim(), newPassword: password })).data,
  })

  if (reset.isSuccess) {
    return (
      <div style={{ display: 'grid', gap: 18 }}>
        <p style={note}>{reset.data.message}</p>
        <Link href={ROUTES.LOGIN} style={{ ...button, textAlign: 'center', textDecoration: 'none' }}>Go to sign in</Link>
      </div>
    )
  }

  if (!sentTo) {
    return (
      <form
        style={{ display: 'grid', gap: 18 }}
        onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) request.mutate(email) }}
      >
        <div>
          <label htmlFor="fp-email" style={label}>Email</label>
          <input id="fp-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={input} placeholder="you@example.com" />
        </div>
        {request.isError && <p style={errorText}>{message(request.error)}</p>}
        <button type="submit" style={{ ...button, opacity: request.isPending ? 0.6 : 1 }} disabled={request.isPending}>
          {request.isPending ? 'Sending…' : 'Send me a code'}
        </button>
      </form>
    )
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = resetPasswordSchema.safeParse({ code, password, confirmPassword: confirm })
    if (!parsed.success) return setFormError(parsed.error.issues[0]?.message ?? 'Please check the form')
    setFormError(null)
    reset.mutate()
  }

  return (
    <form style={{ display: 'grid', gap: 18 }} onSubmit={submit}>
      <p style={note}>{request.data?.message}</p>
      <div>
        <label htmlFor="fp-code" style={label}>6-digit code</label>
        <input id="fp-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} style={input} placeholder="123456" />
      </div>
      <div>
        <label htmlFor="fp-new" style={label}>New password</label>
        <input id="fp-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} style={input} placeholder="At least 8 characters, a capital and a number" />
      </div>
      <div>
        <label htmlFor="fp-confirm" style={label}>Repeat new password</label>
        <input id="fp-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} style={input} />
      </div>
      {(formError || reset.isError) && <p style={errorText}>{formError ?? message(reset.error)}</p>}
      <button type="submit" style={{ ...button, opacity: reset.isPending ? 0.6 : 1 }} disabled={reset.isPending}>
        {reset.isPending ? 'Saving…' : 'Set new password'}
      </button>
      <button type="button" onClick={() => request.mutate(sentTo)} style={{ background: 'none', border: 'none', color: 'var(--color-blue)', fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" }}>
        Didn&apos;t get it? Send a new code
      </button>
    </form>
  )
}
