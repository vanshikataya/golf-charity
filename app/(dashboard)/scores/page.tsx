'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Score = {
  id: string
  score: number
  course: string | null
  played_at: string
  created_at: string
}

const INITIAL_FORM = {
  score: '',
  course: '',
  played_at: new Date().toISOString().split('T')[0],
}

export default function ScoresPage() {
  const [scores, setScores] = useState<Score[]>([])
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [messageType, setMessageType] = useState<'success' | 'warning' | 'error'>('success')

  useEffect(() => {
    async function loadScores() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('scores')
        .select('id, score, course, played_at, created_at')
        .eq('user_id', user.id)
        .order('played_at', { ascending: false })

      setScores((data ?? []) as Score[])
      setLoading(false)
    }

    loadScores()
  }, [])

  function showMessage(type: 'success' | 'warning' | 'error', value: string) {
    setMessageType(type)
    setMessage(value)
  }

  async function addScore(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage(null)

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      showMessage('error', 'Please sign in again before saving a score.')
      setSaving(false)
      return
    }

    const scoreValue = Number.parseInt(form.score, 10)
    if (Number.isNaN(scoreValue) || scoreValue < 1 || scoreValue > 45) {
      showMessage('warning', 'Stableford scores must be between 1 and 45.')
      setSaving(false)
      return
    }

    let nextScores = [...scores]

    if (scores.length >= 5) {
      const oldestScore = [...scores].sort(
        (left, right) =>
          new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
      )[0]

      const { error: deleteError } = await supabase.from('scores').delete().eq('id', oldestScore.id)
      if (deleteError) {
        showMessage('error', deleteError.message)
        setSaving(false)
        return
      }

      nextScores = scores.filter((score) => score.id !== oldestScore.id)
      showMessage('warning', 'Oldest score removed automatically to keep your latest 5 rounds.')
    }

    const { data: insertedScore, error: insertError } = await supabase
      .from('scores')
      .insert({
        user_id: user.id,
        score: scoreValue,
        course: form.course || null,
        played_at: form.played_at,
      })
      .select('id, score, course, played_at, created_at')
      .single()

    if (insertError || !insertedScore) {
      showMessage('error', insertError?.message ?? 'Unable to save score.')
      setSaving(false)
      return
    }

    const updatedScores = [insertedScore as Score, ...nextScores].sort(
      (left, right) =>
        new Date(right.played_at).getTime() - new Date(left.played_at).getTime(),
    )

    setScores(updatedScores)
    setForm((current) => ({ ...current, score: '', course: '' }))
    if (scores.length < 5) {
      showMessage('success', 'Score added successfully.')
    }
    setSaving(false)
    window.setTimeout(() => setMessage(null), 3000)
  }

  async function deleteScore(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from('scores').delete().eq('id', id)

    if (error) {
      showMessage('error', error.message)
      return
    }

    setScores((current) => current.filter((score) => score.id !== id))
    showMessage('success', 'Score deleted.')
    window.setTimeout(() => setMessage(null), 3000)
  }

  const averageScore = scores.length
    ? (scores.reduce((total, score) => total + score.score, 0) / scores.length).toFixed(1)
    : null

  const bestScore = scores.length ? Math.max(...scores.map((score) => score.score)) : null

  function getScoreColor(score: number) {
    if (score >= 36) return '#4ade80'
    if (score >= 28) return '#fbbf24'
    return '#f87171'
  }

  function getScoreLabel(score: number) {
    if (score >= 36) return 'Excellent'
    if (score >= 28) return 'Good'
    if (score >= 20) return 'Average'
    return 'Below target'
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading scores...
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
          Golf Scores
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Enter your last 5 Stableford rounds. Each score must be between 1 and 45 and include the round date.
        </p>
      </div>

      <div
        style={{
          backgroundColor: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.2)',
          borderRadius: '1rem',
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          fontSize: '0.84rem',
          color: '#c7d2fe',
          lineHeight: '1.6',
        }}
      >
        Stableford reminder: the app only keeps your latest 5 rounds. A new score automatically replaces the oldest
        saved round once you hit the limit.
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        {[
          { label: 'Rounds Tracked', value: `${scores.length} / 5` },
          { label: 'Average Score', value: averageScore ?? '-' },
          { label: 'Best Score', value: bestScore ?? '-' },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
            <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: '700', color: '#4ade80' }}>
              {stat.value}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Add a Round</h2>
        <form onSubmit={addScore}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1rem',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
                Stableford score
              </label>
              <input
                type="number"
                min={1}
                max={45}
                placeholder="e.g. 32"
                value={form.score}
                onChange={(event) => setForm((current) => ({ ...current, score: event.target.value }))}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
                Course name
              </label>
              <input
                type="text"
                placeholder="e.g. St Andrews"
                value={form.course}
                onChange={(event) => setForm((current) => ({ ...current, course: event.target.value }))}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
                Date played
              </label>
              <input
                type="date"
                value={form.played_at}
                onChange={(event) => setForm((current) => ({ ...current, played_at: event.target.value }))}
                required
              />
            </div>
          </div>

          {scores.length >= 5 ? (
            <div
              style={{
                backgroundColor: 'rgba(245,158,11,0.1)',
                border: '1px solid rgba(245,158,11,0.3)',
                borderRadius: '0.75rem',
                padding: '0.75rem 1rem',
                color: '#fbbf24',
                fontSize: '0.8rem',
                marginBottom: '1rem',
              }}
            >
              Adding a new score will remove the oldest of your saved 5 rounds.
            </div>
          ) : null}

          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add Score'}
          </button>
        </form>

        {message ? (
          <div
            style={{
              marginTop: '1rem',
              backgroundColor:
                messageType === 'success'
                  ? 'rgba(34,197,94,0.1)'
                  : messageType === 'warning'
                    ? 'rgba(245,158,11,0.1)'
                    : 'rgba(239,68,68,0.1)',
              border: `1px solid ${
                messageType === 'success'
                  ? 'rgba(34,197,94,0.3)'
                  : messageType === 'warning'
                    ? 'rgba(245,158,11,0.3)'
                    : 'rgba(239,68,68,0.3)'
              }`,
              borderRadius: '0.75rem',
              padding: '0.75rem 1rem',
              color:
                messageType === 'success'
                  ? '#4ade80'
                  : messageType === 'warning'
                    ? '#fbbf24'
                    : '#fca5a5',
              fontSize: '0.875rem',
            }}
          >
            {message}
          </div>
        ) : null}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #1e2d21', fontWeight: '600' }}>
          Your Last 5 Rounds
        </div>

        {!scores.length ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
            No scores yet. Add your first Stableford round above.
          </div>
        ) : (
          scores.map((score, index) => (
            <div
              key={score.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.5rem',
                borderBottom: index < scores.length - 1 ? '1px solid #1e2d21' : 'none',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    fontWeight: '600',
                  }}
                >
                  {index + 1}
                </div>
                <div>
                  <div style={{ fontWeight: '500', color: 'white' }}>{score.course || 'Unknown course'}</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem' }}>
                    {score.played_at}
                  </div>
                </div>
              </div>

              <div className="responsive-actions" style={{ gap: '0.75rem' }}>
                <div style={{ textAlign: 'right' }}>
                  <div
                    className="font-display"
                    style={{
                      fontSize: '2rem',
                      fontWeight: '700',
                      color: getScoreColor(score.score),
                      lineHeight: 1,
                    }}
                  >
                    {score.score}
                  </div>
                  <div
                    style={{
                      fontSize: '0.65rem',
                      color: getScoreColor(score.score),
                      opacity: 0.8,
                      marginTop: '0.15rem',
                    }}
                  >
                    {getScoreLabel(score.score)}
                  </div>
                </div>
                <button type="button" className="btn-ghost" onClick={() => deleteScore(score.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <p style={{ textAlign: 'center', color: '#4b5563', fontSize: '0.75rem', marginTop: '1rem' }}>
        Scores are shown in reverse chronological order, with the newest round first.
      </p>
    </div>
  )
}
