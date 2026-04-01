'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Score = {
  id: string
  score: number
  course: string
  played_at: string
  created_at: string
}

export default function ScoresPage() {
  const [scores, setScores] = useState<Score[]>([])
  const [form, setForm] = useState({
    score: '',
    course: '',
    played_at: new Date().toISOString().split('T')[0],
  })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [msgType, setMsgType] = useState<'success' | 'warning'>('success')
  const supabase = createClient()

  async function loadScores() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('scores')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setScores(data || [])
  }

  useEffect(() => { loadScores() }, [])

  async function addScore(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMsg('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const scoreVal = parseInt(form.score)
    if (scoreVal < 1 || scoreVal > 45) {
      setMsg('Score must be between 1 and 45 (Stableford format)')
      setMsgType('warning')
      setLoading(false)
      return
    }

    if (scores.length >= 5) {
      const oldest = [...scores].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )[0]
      await supabase.from('scores').delete().eq('id', oldest.id)
      setMsg('Oldest score was replaced automatically.')
      setMsgType('warning')
    } else {
      setMsg('Score added successfully!')
      setMsgType('success')
    }

    await supabase.from('scores').insert({
      user_id: user.id,
      score: scoreVal,
      course: form.course || null,
      played_at: form.played_at,
    })

    setForm(p => ({ ...p, score: '', course: '' }))
    await loadScores()
    setLoading(false)
    setTimeout(() => setMsg(''), 3000)
  }

  async function deleteScore(id: string) {
    await supabase.from('scores').delete().eq('id', id)
    setScores(s => s.filter(x => x.id !== id))
  }

  const avgScore = scores.length
    ? (scores.reduce((a, s) => a + s.score, 0) / scores.length).toFixed(1)
    : null

  const bestScore = scores.length
    ? Math.max(...scores.map(s => s.score))
    : null

  function getScoreColor(score: number) {
    if (score >= 36) return '#4ade80'
    if (score >= 28) return '#fbbf24'
    return '#f87171'
  }

  function getScoreLabel(score: number) {
    if (score >= 36) return 'Excellent'
    if (score >= 28) return 'Good'
    if (score >= 20) return 'Average'
    return 'Below Par'
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{
          fontSize: '2.5rem', fontWeight: '900', color: 'white'
        }}>
          Golf Scores ???
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Stableford format � Range: 1�45 � Last 5 rounds tracked
        </p>
      </div>

      {/* Stableford info banner */}
      <div style={{
        backgroundColor: 'rgba(99,102,241,0.08)',
        border: '1px solid rgba(99,102,241,0.2)',
        borderRadius: '1rem',
        padding: '1rem 1.25rem',
        marginBottom: '1.5rem',
        fontSize: '0.825rem',
        color: '#a5b4fc',
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'flex-start',
      }}>
        <span style={{ fontSize: '1.1rem' }}>??</span>
        <div>
          <strong>Stableford Scoring:</strong> Points awarded per hole based on your handicap.
          Par = 2 points. Birdie = 3 pts. Eagle = 4 pts. Bogey = 1 pt. Double bogey or worse = 0 pts.
          A typical good round scores 28�36+ points.
        </div>
      </div>

      {/* Mini stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem',
      }}>
        {[
          { label: 'Rounds Tracked', value: `${scores.length} / 5` },
          { label: 'Average Score', value: avgScore ?? '�' },
          { label: 'Best Score', value: bestScore ?? '�' },
        ].map(s => (
          <div key={s.label} className="card" style={{
            padding: '1.25rem', textAlign: 'center'
          }}>
            <div className="font-display" style={{
              fontSize: '1.75rem', fontWeight: '700', color: '#4ade80'
            }}>
              {s.value}
            </div>
            <div style={{
              fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem'
            }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Add Score Form */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
          Add a Round
        </h2>
        <form onSubmit={addScore}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}>
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                color: '#9ca3af', marginBottom: '0.35rem'
              }}>
                Stableford Score * (1�45)
              </label>
              <input
                type="number"
                placeholder="e.g. 32"
                value={form.score}
                min={1}
                max={45}
                onChange={e => setForm(p => ({ ...p, score: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                color: '#9ca3af', marginBottom: '0.35rem'
              }}>
                Course Name
              </label>
              <input
                type="text"
                placeholder="e.g. St Andrews"
                value={form.course}
                onChange={e => setForm(p => ({ ...p, course: e.target.value }))}
              />
            </div>
            <div>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                color: '#9ca3af', marginBottom: '0.35rem'
              }}>
                Date Played *
              </label>
              <input
                type="date"
                value={form.played_at}
                onChange={e => setForm(p => ({ ...p, played_at: e.target.value }))}
                required
              />
            </div>
          </div>

          {scores.length >= 5 && (
            <div style={{
              backgroundColor: 'rgba(245,158,11,0.1)',
              border: '1px solid rgba(245,158,11,0.3)',
              borderRadius: '0.75rem',
              padding: '0.75rem 1rem',
              color: '#fbbf24',
              fontSize: '0.8rem',
              marginBottom: '1rem',
            }}>
              ?? You have 5 scores stored. Adding a new one will remove your oldest.
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : '+ Add Score'}
          </button>
        </form>

        {msg && (
          <div style={{
            marginTop: '1rem',
            backgroundColor: msgType === 'success'
              ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
            border: `1px solid ${msgType === 'success'
              ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.3)'}`,
            borderRadius: '0.75rem',
            padding: '0.75rem 1rem',
            color: msgType === 'success' ? '#4ade80' : '#fbbf24',
            fontSize: '0.875rem',
          }}>
            {msgType === 'success' ? '?' : '??'} {msg}
          </div>
        )}
      </div>

      {/* Score List */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid #1e2d21',
          fontWeight: '600',
        }}>
          Your Last 5 Rounds
        </div>

        {!scores.length ? (
          <div style={{
            padding: '3rem', textAlign: 'center', color: '#6b7280'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>???</div>
            No scores yet. Add your first round above.
          </div>
        ) : (
          scores.map((s, i) => (
            <div key={s.id} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem 1.5rem',
              borderBottom: i < scores.length - 1 ? '1px solid #1e2d21' : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', color: '#6b7280', fontWeight: '600',
                }}>
                  {i + 1}
                </div>
                <div>
                  <div style={{ fontWeight: '500', color: 'white' }}>
                    {s.course || 'Unknown Course'}
                  </div>
                  <div style={{
                    fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem'
                  }}>
                    {s.played_at}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ textAlign: 'right' }}>
                  <div className="font-display" style={{
                    fontSize: '2rem', fontWeight: '700',
                    color: getScoreColor(s.score),
                    lineHeight: 1,
                  }}>
                    {s.score}
                  </div>
                  <div style={{
                    fontSize: '0.65rem',
                    color: getScoreColor(s.score),
                    opacity: 0.8,
                    marginTop: '0.15rem',
                  }}>
                    {getScoreLabel(s.score)}
                  </div>
                </div>
                <button
                  onClick={() => deleteScore(s.id)}
                  style={{
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#4b5563',
                    fontSize: '1rem', padding: '0.25rem',
                  }}
                  onMouseOver={e => (e.currentTarget.style.color = '#f87171')}
                  onMouseOut={e => (e.currentTarget.style.color = '#4b5563')}
                >
                  ?
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <p style={{
        textAlign: 'center', color: '#4b5563',
        fontSize: '0.75rem', marginTop: '1rem'
      }}>
        {scores.length}/5 scores � ?? Excellent (36+) � ?? Good (28�35) � ?? Below (under 28)
      </p>
    </div>
  )
}
