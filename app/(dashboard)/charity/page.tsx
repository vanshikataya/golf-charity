'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Charity = {
  id: string
  name: string
  description: string
}

export default function CharityPage() {
  const [charities, setCharities] = useState<Charity[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()

      const { data: chars } = await supabase
        .from('charities')
        .select('*')
        .eq('active', true)

      setCharities(chars || [])

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('charity_id')
          .eq('id', user.id)
          .single()
        setSelected(profile?.charity_id || null)
      }

      setLoading(false)
    }
    load()
  }, [])

  async function save() {
    if (!selected) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase
      .from('profiles')
      .update({ charity_id: selected })
      .eq('id', user.id)

    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const icons = ['??', '???', '???', '??']
  const colors = [
    'rgba(239,68,68,0.08)',
    'rgba(34,197,94,0.08)',
    'rgba(245,158,11,0.08)',
    'rgba(99,102,241,0.08)',
  ]
  const borderColors = [
    'rgba(239,68,68,0.25)',
    'rgba(34,197,94,0.25)',
    'rgba(245,158,11,0.25)',
    'rgba(99,102,241,0.25)',
  ]

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading charities...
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
          Choose Your Charity ??
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          A portion of every subscription goes to your chosen cause
        </p>
      </div>

      {/* Info banner */}
      <div style={{
        backgroundColor: 'rgba(34,197,94,0.08)',
        border: '1px solid rgba(34,197,94,0.2)',
        borderRadius: '1rem',
        padding: '1rem 1.25rem',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        color: '#4ade80',
        fontSize: '0.875rem',
      }}>
        <span style={{ fontSize: '1.25rem' }}>??</span>
        <span>
          You can change your charity selection at any time.
          Your votes are tallied monthly.
        </span>
      </div>

      {/* Charity Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem',
      }}>
        {charities.map((c, i) => {
          const isSelected = selected === c.id
          return (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              style={{
                textAlign: 'left',
                background: isSelected ? colors[i % colors.length] : '#111a14',
                border: `1px solid ${isSelected ? borderColors[i % borderColors.length] : '#1e2d21'}`,
                borderRadius: '1rem',
                padding: '1.5rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                width: '100%',
                position: 'relative',
              }}
            >
              {/* Selected checkmark */}
              {isSelected && (
                <div style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  backgroundColor: '#22c55e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  color: 'black',
                  fontWeight: '900',
                }}>
                  ?
                </div>
              )}

              {/* Icon */}
              <div style={{
                fontSize: '2.5rem',
                marginBottom: '0.75rem',
                lineHeight: 1,
              }}>
                {icons[i % icons.length]}
              </div>

              {/* Name */}
              <div style={{
                fontWeight: '700',
                fontSize: '1.05rem',
                color: 'white',
                marginBottom: '0.4rem',
              }}>
                {c.name}
              </div>

              {/* Description */}
              <div style={{
                fontSize: '0.825rem',
                color: '#9ca3af',
                lineHeight: '1.5',
              }}>
                {c.description}
              </div>

            </button>
          )
        })}
      </div>

      {/* Save button row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        padding: '1.5rem',
        backgroundColor: '#111a14',
        border: '1px solid #1e2d21',
        borderRadius: '1rem',
      }}>
        <button
          onClick={save}
          className="btn-primary"
          disabled={!selected}
          style={{ minWidth: '160px' }}
        >
          Save Selection
        </button>

        {selected && !saved && (
          <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>
            {charities.find(c => c.id === selected)?.name} selected
          </span>
        )}

        {saved && (
          <span style={{
            color: '#4ade80',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}>
            ? Saved successfully!
          </span>
        )}
      </div>

      {/* Footer note */}
      <p style={{
        color: '#4b5563',
        fontSize: '0.75rem',
        marginTop: '1rem',
        textAlign: 'center',
      }}>
        Not seeing a charity you love? Contact us to suggest one.
      </p>

    </div>
  )
}
