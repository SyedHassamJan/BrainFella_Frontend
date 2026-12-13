'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import api from '@/lib/api'
import { ROUTES } from '@/constants/routes'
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
const ghost: React.CSSProperties = { ...button, background: 'transparent', color: 'var(--color-dark)', border: '1px solid rgba(0,0,0,0.12)' }
const note: React.CSSProperties = { fontSize: '0.88rem', color: 'var(--color-text-muted)', fontFamily: "'DM Sans', sans-serif", lineHeight: 1.45 }
const errorText: React.CSSProperties = { fontSize: '0.82rem', color: '#be123c', fontFamily: "'DM Sans', sans-serif" }

function message(err: unknown): string {
  const e = err as AxiosError<ApiError> | null
  const m = e?.response?.data?.message
  return (Array.isArray(m) ? m[0] : m) ?? e?.message ?? 'Something went wrong. Please try again.'
}

/** New accounts confirm their email with the 6-digit code from the sign-up email before they can sign in. */
export function VerifyEmailForm() {
  const params = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [code, setCode] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const verify = useMutation({
    mutationFn: async () => (await api.post<{ message: string }>('/auth/verify-email', { email: email.trim().toLowerCase(), code: code.trim() })).data,
  })
  const resend = useMutation({
    mutationFn: async () => (await api.post<{ message: string }>('/auth/resend-verification', { email: email.trim().toLowerCase() })).data,
  })

  if (verify.isSuccess) {
    return (
      <div style={{ display: 'grid', gap: 18 }}>
        <p style={note}>{verify.data.message}</p>
        <Link href={ROUTES.LOGIN} style={{ ...button, textAlign: 'center', textDecoration: 'none' }}>Go to sign in</Link>
      </div>
    )
  }

  return (
    <form
      style={{ display: 'grid', gap: 18 }}
      onSubmit={(e) => {
        e.preventDefault()
        setFormError(null)
        if (!email.includes('@')) return setFormError('Please enter the email you signed up with.')
        if (!/^\d{6}$/.test(code.trim())) return setFormError('The code is the 6 digits from the email.')
        verify.mutate()
      }}
    >
      <div>
        <label htmlFor="verify-email" style={label}>Email</label>
        <input id="verify-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={input} />
      </div>
      <div>
        <label htmlFor="verify-code" style={label}>6-digit code</label>
        <input
          id="verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456"
          value={code} onChange={(e) => setCode(e.target.value)} style={input}
        />
      </div>
      {formError || verify.isError ? <p role="alert" style={errorText}>{formError ?? message(verify.error)}</p> : null}
      <button type="submit" style={button} disabled={verify.isPending}>{verify.isPending ? 'Checking…' : 'Confirm my email'}</button>
      <button type="button" style={ghost} disabled={resend.isPending || !email.includes('@')} onClick={() => resend.mutate()}>
        {resend.isPending ? 'Sending…' : 'Send me a new code'}
      </button>
      {resend.isSuccess ? <p style={note}>{resend.data.message}</p> : null}
      {resend.isError ? <p role="alert" style={errorText}>{message(resend.error)}</p> : null}
      <p style={note}>Can&apos;t find it? Check your spam or junk folder. The code expires in 15 minutes.</p>
    </form>
  )
}
