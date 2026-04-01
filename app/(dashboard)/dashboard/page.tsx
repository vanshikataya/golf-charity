import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCharityContribution } from '@/lib/charity-contribution'
import { createClient } from '@/lib/supabase/server'
import { getSubscriptionPlan } from '@/lib/subscription-plans'

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  let charityName = 'None selected'
  if (profile?.charity_id) {
    const { data: charity } = await supabase
      .from('charities')
      .select('name')
      .eq('id', profile.charity_id)
      .single()

    if (charity?.name) {
      charityName = charity.name
    }
  }

  const { data: scores } = await supabase
    .from('scores')
    .select('*')
    .eq('user_id', user.id)
    .order('played_at', { ascending: false })
    .limit(5)

  const { data: nextDraw } = await supabase
    .from('draws')
    .select('*')
    .eq('status', 'pending')
    .order('draw_date')
    .limit(1)
    .maybeSingle()

  const avgScore = scores?.length
    ? Math.round(scores.reduce((sum, score) => sum + score.score, 0) / scores.length)
    : null

  const firstName = profile?.full_name?.split(' ')[0] || 'Golfer'
  const subscriptionPlan = getSubscriptionPlan(
    typeof user.user_metadata?.subscription_plan === 'string'
      ? user.user_metadata.subscription_plan
      : null,
  )

  const membershipLabel = profile?.subscription_active
    ? subscriptionPlan?.id === 'yearly'
      ? 'Annual'
      : subscriptionPlan?.id === 'monthly'
        ? 'Monthly'
        : 'Active'
    : 'Inactive'

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1
          className="font-display"
          style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}
        >
          Welcome back, {firstName}
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>Here is your overview.</p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        {[
          {
            label: 'Avg Score',
            value: avgScore !== null ? String(avgScore) : '-',
            sub: `${scores?.length ?? 0} rounds tracked`,
          },
          {
            label: 'Your Charity',
            value: charityName,
            sub: `${formatCharityContribution(profile?.charity_contribution_percent)} contribution`,
          },
          {
            label: 'Membership',
            value: membershipLabel,
            sub: profile?.subscription_active
              ? 'Eligible for the next draw'
              : 'Pick a plan to join draws',
          },
          {
            label: 'Next Draw',
            value: nextDraw?.draw_date ?? 'TBD',
            sub: `Pot: GBP${nextDraw?.total_pot ?? 0}`,
          },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ padding: '1.5rem' }}>
            <div
              style={{
                fontSize: '0.7rem',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: '0.5rem',
              }}
            >
              {stat.label}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: '1.4rem',
                fontWeight: '700',
                color: '#4ade80',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {stat.value}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: '0.25rem' }}>
              {stat.sub}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem' }}>Recent Scores</h2>
          <Link
            href="/scores"
            style={{ fontSize: '0.875rem', color: '#4ade80', textDecoration: 'none' }}
          >
            Manage
          </Link>
        </div>

        {!scores?.length ? (
          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
            No scores yet.{' '}
            <Link href="/scores" style={{ color: '#4ade80' }}>
              Add your first round
            </Link>
          </p>
        ) : (
          <div>
            {scores.map((score, index) => (
              <div
                key={score.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem 0',
                  borderBottom: index < scores.length - 1 ? '1px solid #1e2d21' : 'none',
                }}
              >
                <div>
                  <span style={{ fontWeight: '500' }}>{score.course || 'Unknown Course'}</span>
                  <span
                    style={{
                      color: '#6b7280',
                      fontSize: '0.8rem',
                      marginLeft: '0.5rem',
                    }}
                  >
                    {score.played_at}
                  </span>
                </div>
                <span
                  className="font-display"
                  style={{ fontSize: '1.5rem', fontWeight: '700', color: '#4ade80' }}
                >
                  {score.score}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
        }}
      >
        {[
          { href: '/scores', label: 'Add Score' },
          { href: '/subscription', label: 'Membership' },
          { href: '/verification', label: 'Verify Win' },
          { href: '/charity', label: 'Pick Charity' },
          { href: '/draw', label: 'View Draw' },
        ].map((item) => (
          <Link key={item.href} href={item.href} style={{ display: 'block', textDecoration: 'none' }}>
            <div className="card" style={{ padding: '1.25rem', textAlign: 'center', cursor: 'pointer' }}>
              <div style={{ color: '#d1d5db', fontWeight: '500', fontSize: '0.95rem' }}>
                {item.label}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
