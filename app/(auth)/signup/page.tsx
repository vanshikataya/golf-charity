'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { full_name: form.name },
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ backgroundColor: '#0a0f0d' }}>

      <div style={{ width: '100%', maxWidth: '420px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⛳</div>
          <h1 className="font-display" style={{
            fontSize: '2rem', fontWeight: '900', color: 'white'
          }}>
            Join GolfGives
          </h1>
          <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>
            Create your account to get started
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '2rem' }}>
          <form onSubmit={handleSubmit}>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block', fontSize: '0.875rem',
                color: '#9ca3af', marginBottom: '0.4rem'
              }}>
                Full Name
              </label>
              <input
                type="text"
                placeholder="John Doe"
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block', fontSize: '0.875rem',
                color: '#9ca3af', marginBottom: '0.4rem'
              }}>
                Email
              </label>
              <input
                type="email"
                placeholder="john@example.com"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                required
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block', fontSize: '0.875rem',
                color: '#9ca3af', marginBottom: '0.4rem'
              }}>
                Password
              </label>
              <input
                type="password"
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                required
                minLength={6}
              />
            </div>

            {error && (
              <div style={{
                backgroundColor: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '0.75rem',
                padding: '0.75rem 1rem',
                color: '#f87171',
                fontSize: '0.875rem',
                marginBottom: '1rem'
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', textAlign: 'center' }}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

          </form>
        </div>

        <p style={{
          textAlign: 'center', color: '#6b7280',
          marginTop: '1.5rem', fontSize: '0.875rem'
        }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: '#4ade80' }}>
            Sign in
          </Link>
        </p>

      </div>
    </div>
  )
}