import Link from 'next/link'
import { redirect } from 'next/navigation'
import AdminClaimsPanel from '@/components/AdminClaimsPanel'
import AdminDrawControls from '@/components/AdminDrawControls'
import AdminManagementPanel from '@/components/AdminManagementPanel'
import { formatCharityContribution } from '@/lib/charity-contribution'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { normalizeDrawNumber } from '@/lib/draw-engine'
import { type WinnerClaimRecord } from '@/lib/winner-verification'

export default async function AdminPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  const admin = createAdminClient()

  const [
    { count: memberCount },
    { count: scoreCount },
    { data: members },
    { data: recentScores },
    { data: draws },
    { data: charities },
  ] = await Promise.all([
    admin.from('profiles').select('*', { count: 'exact', head: true }),
    admin.from('scores').select('*', { count: 'exact', head: true }),
    admin
      .from('profiles')
      .select('id, full_name, role, subscription_active, charity_id, charity_contribution_percent, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
    admin
      .from('scores')
      .select('id, user_id, score, course, played_at, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
    admin.from('draws').select('*').order('draw_date', { ascending: false }).limit(10),
    admin.from('charities').select('*'),
  ])

  const claimsResponse = await supabase
    .from('winner_claims')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20)

  const claimsTableReady = !claimsResponse.error
  const claims = claimsTableReady ? ((claimsResponse.data ?? []) as WinnerClaimRecord[]) : []
  const activeMemberCount = members?.filter((member) => member.subscription_active).length ?? 0
  const completedDrawCount = draws?.filter((draw) => draw.status === 'completed').length ?? 0
  const pendingDrawCount = draws?.filter((draw) => draw.status === 'pending').length ?? 0
  const totalPotValue = draws?.reduce((sum, draw) => sum + Number(draw.total_pot ?? 0), 0) ?? 0
  const approvedClaimCount = claims.filter((claim) => claim.status === 'approved').length
  const paidClaimCount = claims.filter((claim) => claim.payout_status === 'paid').length

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0f0d', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '980px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
              Admin Panel
            </h1>
            <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
              Platform overview, recent draw history, and winner verification review.
            </p>
          </div>
          <Link
            href="/dashboard"
            style={{
              display: 'inline-block',
              border: '1px solid #1e2d21',
              borderRadius: '0.75rem',
              padding: '0.5rem 1rem',
              color: '#9ca3af',
              textDecoration: 'none',
              fontSize: '0.875rem',
            }}
          >
            Back to Dashboard
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          {[
            { label: 'Total Members', value: memberCount ?? 0 },
            { label: 'Active Members', value: activeMemberCount },
            { label: 'Total Scores', value: scoreCount ?? 0 },
            { label: 'Charities', value: charities?.length ?? 0 },
            { label: 'Draws Created', value: draws?.length ?? 0 },
            { label: 'Completed Draws', value: completedDrawCount },
            { label: 'Pending Draws', value: pendingDrawCount },
            { label: 'Pending Claims', value: claims.filter((claim) => claim.status === 'pending').length },
            { label: 'Approved Claims', value: approvedClaimCount },
            { label: 'Paid Claims', value: paidClaimCount },
          ].map((stat) => (
            <div key={stat.label} className="card" style={{ padding: '1.25rem', textAlign: 'center' }}>
              <div className="font-display" style={{ fontSize: '2rem', fontWeight: '900', color: '#4ade80' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <AdminDrawControls initialDraws={draws ?? []} activeMemberCount={activeMemberCount} />
        </div>

        <div
          className="card"
          style={{
            padding: '1.5rem',
            marginBottom: '1.5rem',
            backgroundColor: 'rgba(34,197,94,0.05)',
            borderColor: 'rgba(34,197,94,0.15)',
          }}
        >
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Analytics Snapshot</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase' }}>Total Pot Value</div>
              <div className="font-display" style={{ fontSize: '1.6rem', color: '#4ade80', marginTop: '0.3rem' }}>
                GBP{totalPotValue.toFixed(2)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase' }}>Claim Approval Rate</div>
              <div className="font-display" style={{ fontSize: '1.6rem', color: '#4ade80', marginTop: '0.3rem' }}>
                {claims.length ? `${Math.round((approvedClaimCount / claims.length) * 100)}%` : '0%'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase' }}>Payout Completion</div>
              <div className="font-display" style={{ fontSize: '1.6rem', color: '#4ade80', marginTop: '0.3rem' }}>
                {approvedClaimCount ? `${Math.round((paidClaimCount / approvedClaimCount) * 100)}%` : '0%'}
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <AdminClaimsPanel initialClaims={claims} claimsTableReady={claimsTableReady} />
        </div>

        <AdminManagementPanel
          initialMembers={members ?? []}
          initialScores={recentScores ?? []}
          initialCharities={charities ?? []}
        />

        <div className="card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div
            style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #1e2d21',
              fontWeight: '600',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>Members</span>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{memberCount} total</span>
          </div>

          <div className="responsive-scroll">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2d21' }}>
                  {['Name', 'Role', 'Subscribed', 'Charity %', 'Joined'].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: 'left',
                        padding: '0.75rem 1.5rem',
                        fontSize: '0.7rem',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        fontWeight: '600',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!members?.length ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                      No members yet
                    </td>
                  </tr>
                ) : (
                  members.map((member, index) => (
                    <tr
                      key={member.id}
                      style={{
                        borderBottom: index < members.length - 1 ? '1px solid #1e2d21' : 'none',
                      }}
                    >
                      <td style={{ padding: '0.875rem 1.5rem', fontWeight: '500' }}>
                        {member.full_name || 'Unknown'}
                      </td>
                      <td style={{ padding: '0.875rem 1.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            backgroundColor:
                              member.role === 'admin'
                                ? 'rgba(245,158,11,0.15)'
                                : 'rgba(255,255,255,0.05)',
                            color: member.role === 'admin' ? '#fbbf24' : '#9ca3af',
                            fontWeight: '600',
                          }}
                        >
                          {member.role}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            backgroundColor: member.subscription_active
                              ? 'rgba(34,197,94,0.15)'
                              : 'rgba(239,68,68,0.1)',
                            color: member.subscription_active ? '#4ade80' : '#f87171',
                            fontWeight: '600',
                          }}
                        >
                          {member.subscription_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1.5rem', color: '#d1d5db', fontSize: '0.875rem' }}>
                        {formatCharityContribution(member.charity_contribution_percent)}
                      </td>
                      <td style={{ padding: '0.875rem 1.5rem', color: '#6b7280', fontSize: '0.875rem' }}>
                        {new Date(member.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div
            style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #1e2d21',
              fontWeight: '600',
            }}
          >
            Charities
          </div>
          {charities?.map((charity, index) => (
            <div
              key={charity.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem 1.5rem',
                borderBottom: index < charities.length - 1 ? '1px solid #1e2d21' : 'none',
              }}
            >
              <div>
                <div style={{ fontWeight: '500' }}>{charity.name}</div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.15rem' }}>
                  {charity.description}
                </div>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '999px',
                  backgroundColor: charity.active
                    ? 'rgba(34,197,94,0.15)'
                    : 'rgba(239,68,68,0.1)',
                  color: charity.active ? '#4ade80' : '#f87171',
                  fontWeight: '600',
                }}
              >
                {charity.active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
        </div>

        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #1e2d21',
              fontWeight: '600',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>Draws</span>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{draws?.length} total</span>
          </div>

          {!draws?.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
              No draws created yet
            </div>
          ) : (
            draws.map((draw, index) => (
              <div
                key={draw.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '1rem 1.5rem',
                  borderBottom: index < draws.length - 1 ? '1px solid #1e2d21' : 'none',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: '500' }}>{draw.draw_date}</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.1rem' }}>
                    Pot: GBP{Number(draw.total_pot ?? 0).toFixed(2)}
                    {draw.winning_number
                      ? ` | Winning number: ${normalizeDrawNumber(draw.winning_number)}`
                      : ' | Winning number pending'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: '0.15rem' }}>
                    Prize tiers: 5-match 40% | 4-match 35% | 3-match 25%
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    backgroundColor:
                      draw.status === 'completed'
                        ? 'rgba(34,197,94,0.15)'
                        : 'rgba(245,158,11,0.1)',
                    color: draw.status === 'completed' ? '#4ade80' : '#fbbf24',
                    fontWeight: '600',
                  }}
                >
                  {draw.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
