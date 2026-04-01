'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function DrawPage() {
  const [draws, setDraws] = useState<any[]>([])
  const [myTickets, setMyTickets] = useState<any[]>([])
  const [rolling, setRolling] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()

      const { data: d } = await supabase
        .from('draws')
        .select('*')
        .order('draw_date', { ascending: false })
        .limit(5)

      setDraws(d || [])

      if (user) {
        const { data: t } = await supabase
          .from('tickets')
          .select('*')
          .eq('user_id', user.id)
        setMyTickets(t || [])
      }

      setLoading(false)
    }
    load()
  }, [])

  function runDraw() {
    setRolling(true)
    setResult(null)
    let count = 0
    const interval = setInterval(() => {
      setResult(Math.floor(Math.random() * 100) + 1)
      count++
      if (count >= 25) {
        clearInterval(interval)
        setRolling(false)
      }
    }, 80)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading draw info...
      </div>
    )
  }

  return (
    <div>

      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{
          fontSize: '2.5rem', fontWeight: '900', color: 'white'
        }}>
          Prize Draw ??
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Weekly draws for all active subscribers
        </p>
      </div>

      {/* Draw Simulator */}
      <div className="card" style={{
        padding: '3rem 2rem',
        textAlign: 'center',
        marginBottom: '1.5rem',
        position: 'relative',
        overflow: 'hidden',
      }}>

        {/* Background glow */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '300px', height: '300px',
          borderRadius: '50%',
          backgroundColor: rolling
            ? 'rgba(245,158,11,0.06)'
            : result
            ? 'rgba(34,197,94,0.06)'
            : 'transparent',
          transition: 'background-color 0.3s',
          pointerEvents: 'none',
        }} />

        <div style={{
          fontSize: '0.7rem', color: '#6b7280',
          textTransform: 'uppercase', letterSpacing: '0.15em',
          marginBottom: '1.5rem',
        }}>
          Draw Simulator
        </div>

        {/* Number display */}
        <div className="font-display" style={{
          fontSize: '7rem',
          fontWeight: '900',
          lineHeight: 1,
          marginBottom: '2rem',
          transition: 'color 0.1s',
          color: rolling ? '#fbbf24' : result ? '#4ade80' : '#1e2d21',
          minHeight: '112px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {result ?? '?'}
        </div>

        <button
          onClick={runDraw}
          disabled={rolling}
          className="btn-primary"
          style={{ fontSize: '1rem', padding: '0.875rem 2.5rem' }}
        >
          {rolling ? '?? Drawing...' : '?? Run Draw'}
        </button>

        {result && !rolling && (
          <p style={{
            color: '#6b7280', fontSize: '0.875rem', marginTop: '1.25rem'
          }}>
            Winning number:{' '}
            <strong style={{ color: '#4ade80' }}>{result}</strong>
          </p>
        )}
      </div>

      {/* My Tickets */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
          My Tickets
        </h2>

        {!myTickets.length ? (
          <div style={{
            backgroundColor: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: '0.75rem',
            padding: '1rem 1.25rem',
            color: '#fbbf24',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}>
            <span>??</span>
            <span>
              No tickets yet. Active subscribers receive tickets automatically
              when a draw is created.
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {myTickets.map(t => (
              <div key={t.id} style={{
                backgroundColor: 'rgba(34,197,94,0.1)',
                border: '1px solid rgba(34,197,94,0.3)',
                borderRadius: '0.75rem',
                padding: '0.5rem 1rem',
                color: '#4ade80',
                fontFamily: 'Playfair Display, serif',
                fontWeight: '700',
                fontSize: '1.1rem',
              }}>
                #{t.number}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Draws */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid #1e2d21',
          fontWeight: '600',
        }}>
          Recent Draws
        </div>

        {!draws.length ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
            No draws have been run yet.
          </div>
        ) : (
          draws.map((d, i) => (
            <div key={d.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderBottom: i < draws.length - 1 ? '1px solid #1e2d21' : 'none',
            }}>
              <div>
                <div style={{ fontWeight: '500' }}>{d.draw_date}</div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem' }}>
                  Pot: �{d.total_pot}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: d.status === 'completed' ? '#4ade80' : '#fbbf24',
                }}>
                  {d.status === 'completed'
                    ? `Winner: #${d.winning_number}`
                    : '? Pending'}
                </div>
                <div style={{
                  fontSize: '0.7rem',
                  marginTop: '0.15rem',
                  padding: '0.15rem 0.5rem',
                  borderRadius: '999px',
                  display: 'inline-block',
                  backgroundColor: d.status === 'completed'
                    ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
                  color: d.status === 'completed' ? '#4ade80' : '#fbbf24',
                }}>
                  {d.status}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* How it works */}
      <div className="card" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1rem', marginBottom: '1rem' }}>
          How the Draw Works
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem',
        }}>
          {[
            { emoji: '??', title: 'Subscribe', desc: 'Active subscription = draw entry' },
            { emoji: '??', title: 'Get Ticket', desc: 'Assigned a random number 1�100' },
            { emoji: '??', title: 'Weekly Draw', desc: 'Admin runs draw every week' },
            { emoji: '??', title: 'Win Prize', desc: 'Matched number wins the pot' },
          ].map(item => (
            <div key={item.title} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', marginBottom: '0.4rem' }}>
                {item.emoji}
              </div>
              <div style={{ fontWeight: '600', fontSize: '0.875rem', marginBottom: '0.2rem' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
