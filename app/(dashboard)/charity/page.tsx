'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  clampCharityContributionPercent,
  MIN_CHARITY_CONTRIBUTION_PERCENT,
} from '@/lib/charity-contribution'
import { getSubscriptionPlan } from '@/lib/subscription-plans'

type Charity = {
  id: string
  name: string
  description: string
}

export default function CharityPage() {
  const [charities, setCharities] = useState<Charity[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [contributionPercent, setContributionPercent] = useState(MIN_CHARITY_CONTRIBUTION_PERCENT)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [subscriptionPrice, setSubscriptionPrice] = useState<number | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { data: charityRows } = await supabase
        .from('charities')
        .select('*')
        .eq('active', true)

      setCharities(charityRows || [])

      if (user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('charity_id, charity_contribution_percent')
          .eq('id', user.id)
          .single()

        if (profileError) {
          setError('Run supabase/charity-contribution.sql before using contribution percentages.')
        }

        setSelected(profile?.charity_id || null)
        setContributionPercent(
          clampCharityContributionPercent(profile?.charity_contribution_percent ?? MIN_CHARITY_CONTRIBUTION_PERCENT),
        )

        const plan = getSubscriptionPlan(
          typeof user.user_metadata?.subscription_plan === 'string'
            ? user.user_metadata.subscription_plan
            : null,
        )
        setSubscriptionPrice(plan?.price ?? null)
      }

      setLoading(false)
    }

    load()
  }, [])

  async function save() {
    if (!selected) return

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        charity_id: selected,
        charity_contribution_percent: clampCharityContributionPercent(contributionPercent),
      })
      .eq('id', user.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSaved(true)
    setError(null)
    window.setTimeout(() => setSaved(false), 3000)
  }

  const selectedCharity = useMemo(
    () => charities.find((charity) => charity.id === selected) ?? null,
    [charities, selected],
  )

  const estimatedDonationAmount = subscriptionPrice
    ? ((subscriptionPrice * contributionPercent) / 100).toFixed(2)
    : null

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading charity settings...
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
          Choose Your Charity
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Set both your supported charity and the percentage of your membership that goes to it.
        </p>
      </div>

      <div
        style={{
          backgroundColor: 'rgba(34,197,94,0.08)',
          border: '1px solid rgba(34,197,94,0.2)',
          borderRadius: '1rem',
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          color: '#bbf7d0',
          fontSize: '0.9rem',
        }}
      >
        Minimum charity contribution is {MIN_CHARITY_CONTRIBUTION_PERCENT}%. Members can increase it any time.
      </div>

      {error ? (
        <div
          style={{
            marginBottom: '1rem',
            backgroundColor: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            color: '#fca5a5',
            borderRadius: '0.9rem',
            padding: '0.85rem 1rem',
          }}
        >
          {error}
        </div>
      ) : null}

      <div className="responsive-two-col" style={{ marginBottom: '2rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          {charities.map((charity, index) => {
            const isSelected = selected === charity.id
            const backgrounds = [
              'rgba(239,68,68,0.08)',
              'rgba(34,197,94,0.08)',
              'rgba(245,158,11,0.08)',
              'rgba(59,130,246,0.08)',
            ]
            const borders = [
              'rgba(239,68,68,0.25)',
              'rgba(34,197,94,0.25)',
              'rgba(245,158,11,0.25)',
              'rgba(59,130,246,0.25)',
            ]

            return (
              <button
                key={charity.id}
                type="button"
                onClick={() => setSelected(charity.id)}
                style={{
                  textAlign: 'left',
                  backgroundColor: isSelected ? backgrounds[index % backgrounds.length] : '#111a14',
                  border: `1px solid ${isSelected ? borders[index % borders.length] : '#1e2d21'}`,
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '1.05rem', color: 'white' }}>{charity.name}</div>
                <div style={{ fontSize: '0.84rem', color: '#9ca3af', lineHeight: '1.5', marginTop: '0.5rem' }}>
                  {charity.description}
                </div>
                {isSelected ? (
                  <div style={{ color: '#4ade80', fontSize: '0.8rem', marginTop: '0.8rem', fontWeight: '600' }}>
                    Selected
                  </div>
                ) : null}
              </button>
            )
          })}
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
            Contribution Percentage
          </h2>

          <div className="font-display" style={{ fontSize: '2.4rem', color: '#4ade80', marginBottom: '0.5rem' }}>
            {contributionPercent}%
          </div>

          <input
            type="range"
            min={MIN_CHARITY_CONTRIBUTION_PERCENT}
            max={100}
            step={1}
            value={contributionPercent}
            onChange={(event) =>
              setContributionPercent(clampCharityContributionPercent(Number(event.target.value)))
            }
            style={{ width: '100%', padding: 0 }}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              color: '#6b7280',
              fontSize: '0.78rem',
              marginTop: '0.35rem',
            }}
          >
            <span>10% minimum</span>
            <span>100% maximum</span>
          </div>

          <div
            style={{
              marginTop: '1rem',
              padding: '0.9rem 1rem',
              borderRadius: '0.9rem',
              backgroundColor: 'rgba(34,197,94,0.06)',
              border: '1px solid rgba(34,197,94,0.15)',
            }}
          >
            <div style={{ fontSize: '0.78rem', color: '#86efac', textTransform: 'uppercase' }}>
              Estimated donation
            </div>
            <div style={{ marginTop: '0.35rem', color: 'white', fontWeight: '600' }}>
              {estimatedDonationAmount
                ? `GBP${estimatedDonationAmount} per ${subscriptionPrice === 199 ? 'year' : 'payment'}`
                : 'Select a membership plan to preview this amount'}
            </div>
          </div>

          <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '1rem', lineHeight: '1.5' }}>
            {selectedCharity
              ? `${selectedCharity.name} will receive ${contributionPercent}% of your current membership payment.`
              : 'Pick a charity first, then set how much of your membership should go to that cause.'}
          </div>
        </div>
      </div>

      <div
        className="responsive-actions"
        style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: '#111a14',
          border: '1px solid #1e2d21',
          borderRadius: '1rem',
        }}
      >
        <button onClick={save} className="btn-primary" disabled={!selected}>
          Save Charity Settings
        </button>

        {selectedCharity && !saved ? (
          <span style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            {selectedCharity.name} at {contributionPercent}%
          </span>
        ) : null}

        {saved ? <span style={{ color: '#4ade80', fontSize: '0.9rem' }}>Settings saved successfully.</span> : null}
      </div>
    </div>
  )
}
