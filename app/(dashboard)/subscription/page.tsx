'use client'

import { useEffect, useState } from 'react'
import { triggerNotificationEvent } from '@/lib/notification-events'
import { createClient } from '@/lib/supabase/client'
import {
  getSubscriptionPlan,
  subscriptionPlans,
  type PlanInterval,
} from '@/lib/subscription-plans'

type UserSubscriptionState = {
  active: boolean
  currentPlan: PlanInterval | null
  renewsAt: string | null
}

export default function SubscriptionPage() {
  const [state, setState] = useState<UserSubscriptionState>({
    active: false,
    currentPlan: null,
    renewsAt: null,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('subscription_active')
        .eq('id', user.id)
        .single()

      const metadata = user.user_metadata ?? {}
      const currentPlan =
        metadata.subscription_plan === 'monthly' || metadata.subscription_plan === 'yearly'
          ? metadata.subscription_plan
          : null

      setState({
        active: Boolean(profile?.subscription_active),
        currentPlan,
        renewsAt:
          typeof metadata.subscription_renews_at === 'string'
            ? metadata.subscription_renews_at
            : null,
      })
      setLoading(false)
    }

    load()
  }, [])

  async function updateMembership(planId: PlanInterval | null) {
    const supabase = createClient()
    setSaving(planId ?? 'cancel')
    setMessage(null)
    setError(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('Unable to load your account. Please sign in again.')
      setSaving(null)
      return
    }

    const renewalDate = planId ? new Date() : null
    if (renewalDate && planId === 'monthly') {
      renewalDate.setMonth(renewalDate.getMonth() + 1)
    }
    if (renewalDate && planId === 'yearly') {
      renewalDate.setFullYear(renewalDate.getFullYear() + 1)
    }

    const selectedPlan = getSubscriptionPlan(planId)

    const [{ error: profileError }, { error: authError }] = await Promise.all([
      supabase
        .from('profiles')
        .update({ subscription_active: Boolean(planId) })
        .eq('id', user.id),
      supabase.auth.updateUser({
        data: {
          subscription_plan: planId,
          subscription_status: planId ? 'active' : 'inactive',
          subscription_price_gbp: selectedPlan?.price ?? null,
          subscription_renews_at: renewalDate?.toISOString() ?? null,
        },
      }),
    ])

    if (profileError || authError) {
      setError('We could not save your membership yet. Please try again.')
      setSaving(null)
      return
    }

    setState({
      active: Boolean(planId),
      currentPlan: planId,
      renewsAt: renewalDate?.toISOString() ?? null,
    })
    await triggerNotificationEvent({
      type: 'membership_updated',
      userId: user.id,
      planId,
      renewsAt: renewalDate?.toISOString() ?? null,
    })
    setMessage(
      planId
        ? `${selectedPlan?.name} activated. Stripe checkout can plug into this flow next.`
        : 'Membership paused. Your draw eligibility is now inactive.',
    )
    setSaving(null)
  }

  const activePlan = getSubscriptionPlan(state.currentPlan)

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading membership options...
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900' }}>
          Membership Plans
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem', maxWidth: '42rem' }}>
          Step 12 is now live with a monthly and yearly membership flow backed by Supabase.
          Stripe checkout can replace the confirmation action later without changing the page structure.
        </p>
      </div>

      <div
        className="card"
        style={{
          padding: '1.25rem 1.5rem',
          marginBottom: '1.5rem',
          borderColor: state.active ? 'rgba(34,197,94,0.25)' : '#1e2d21',
          backgroundColor: state.active ? 'rgba(34,197,94,0.06)' : '#111a14',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: state.active ? '#4ade80' : '#9ca3af',
                marginBottom: '0.4rem',
              }}
            >
              Current status
            </div>
            <div className="font-display" style={{ fontSize: '1.7rem', fontWeight: '700' }}>
              {state.active && activePlan ? activePlan.name : 'No active membership'}
            </div>
            <div style={{ color: '#9ca3af', marginTop: '0.35rem', fontSize: '0.9rem' }}>
              {state.active
                ? `Draw eligible. ${state.renewsAt ? `Renews ${new Date(state.renewsAt).toLocaleDateString()}.` : ''}`
                : 'Activate a plan to become eligible for draws.'}
            </div>
          </div>

          {state.active ? (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => updateMembership(null)}
              disabled={saving !== null}
            >
              Pause Membership
            </button>
          ) : null}
        </div>
      </div>

      {message || error ? (
        <div
          style={{
            marginBottom: '1.5rem',
            borderRadius: '1rem',
            padding: '1rem 1.25rem',
            border: `1px solid ${error ? 'rgba(248,113,113,0.25)' : 'rgba(34,197,94,0.25)'}`,
            backgroundColor: error ? 'rgba(248,113,113,0.08)' : 'rgba(34,197,94,0.08)',
            color: error ? '#fca5a5' : '#86efac',
          }}
        >
          {error ?? message}
        </div>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1rem',
        }}
      >
        {subscriptionPlans.map((plan) => {
          const isActivePlan = state.active && state.currentPlan === plan.id

          return (
            <div
              key={plan.id}
              className="card"
              style={{
                padding: '1.5rem',
                borderColor: isActivePlan ? 'rgba(34,197,94,0.3)' : '#1e2d21',
                boxShadow: isActivePlan ? '0 0 0 1px rgba(34,197,94,0.12)' : 'none',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>{plan.name}</div>
                  <div style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    {plan.description}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '999px',
                    backgroundColor:
                      plan.id === 'yearly'
                        ? 'rgba(245,158,11,0.12)'
                        : 'rgba(255,255,255,0.06)',
                    color: plan.id === 'yearly' ? '#fbbf24' : '#d1d5db',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {plan.badge}
                </span>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <div
                  className="font-display"
                  style={{
                    fontSize: '2.4rem',
                    lineHeight: 1,
                    fontWeight: '900',
                    color: '#4ade80',
                  }}
                >
                  GBP{plan.price}
                </div>
                <div style={{ color: '#6b7280', fontSize: '0.8rem', marginTop: '0.35rem' }}>
                  {plan.id === 'monthly'
                    ? 'Billed every month'
                    : `Billed yearly, about GBP${plan.yearlyEquivalentMonthly.toFixed(2)}/month`}
                </div>
              </div>

              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '0.9rem',
                  backgroundColor: 'rgba(34,197,94,0.06)',
                  border: '1px solid rgba(34,197,94,0.12)',
                  color: '#bbf7d0',
                  fontSize: '0.82rem',
                  marginBottom: '1rem',
                }}
              >
                {plan.donationCopy}
              </div>

              <div style={{ display: 'grid', gap: '0.6rem', marginBottom: '1.25rem' }}>
                {plan.features.map((feature) => (
                  <div key={feature} style={{ color: '#d1d5db', fontSize: '0.88rem' }}>
                    - {feature}
                  </div>
                ))}
              </div>

              <button
                type="button"
                className={isActivePlan ? 'btn-ghost' : 'btn-primary'}
                onClick={() => updateMembership(plan.id)}
                disabled={saving !== null}
                style={{ width: '100%' }}
              >
                {saving === plan.id
                  ? 'Saving...'
                  : isActivePlan
                    ? 'Current Plan'
                    : `Choose ${plan.id === 'monthly' ? 'Monthly' : 'Yearly'}`}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
