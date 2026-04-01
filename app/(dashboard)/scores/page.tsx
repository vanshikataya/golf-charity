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
      score: parseInt(form.score),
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
    ? Math.round(scores.reduce((a, s) => a + s.score, 0) / scores.length)
    : null

  const bestScore = scores.length
    ? Math.min(...scores.map(s => s.score))
    : null

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
          Your Scores ???
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Track up to 5 rounds � oldest replaced automatically
        </p>
      </div>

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
          <div key={s.label} className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
            <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: '700', color: '#4ade80' }}>
              {s.value}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Add a Round</h2>
        <form onSubmit={addScore}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
                Score *
              </label>
              <input
                type="number"
                placeholder="e.g. 72"
                value={form.score}
                min={50}
                max={150}
                onChange={e => setForm(p => ({ ...p, score: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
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
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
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
              Warning: Adding a new score will remove your oldest one.
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : '+ Add Score'}
          </button>
        </form>

        {msg && (
          <div style={{
            marginTop: '1rem',
            backgroundColor: msgType === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
            border: `1px solid ${msgType === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.3)'}`,
            borderRadius: '0.75rem',
            padding: '0.75rem 1rem',
            color: msgType === 'success' ? '#4ade80' : '#fbbf24',
            fontSize: '0.875rem',
          }}>
            {msgType === 'success' ? '?' : '??'} {msg}
          </div>
        )}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #1e2d21', fontWeight: '600' }}>
          All Scores
        </div>
        {!scores.length ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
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
                  backgroundColor: i === 0 ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem',
                  color: i === 0 ? '#4ade80' : '#6b7280',
                  fontWeight: '600',
                }}>
                  {i + 1}
                </div>
                <div>
                  <div style={{ fontWeight: '500', color: 'white' }}>{s.course || 'Unknown Course'}</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem' }}>{s.played_at}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                <span className="font-display" style={{
                  fontSize: '2rem', fontWeight: '700',
                  color: s.score === bestScore ? '#fbbf24' : '#4ade80',
                }}>
                  {s.score}
                </span>
                <button
                  onClick={() => deleteScore(s.id)}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#4b5563', fontSize: '1rem', padding: '0.25rem',
                  }}
                  onMouseOver={e => (e.currentTarget.style.color = '#f87171')}
                  onMouseOut={e => (e.currentTarget.style.color = '#4b5563')}
                >
                  x
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <p style={{ textAlign: 'center', color: '#4b5563', fontSize: '0.75rem', marginTop: '1rem' }}>
        {scores.length}/5 scores stored � best score shown in gold
      </p>
    </div>
  )
}
