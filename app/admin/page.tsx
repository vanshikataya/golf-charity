import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Check admin role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/dashboard')

  const [
    { count: memberCount },
    { count: scoreCount },
    { data: members },
    { data: draws },
    { data: charities },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('scores').select('*', { count: 'exact', head: true }),
    supabase.from('profiles')
      .select('id, full_name, role, subscription_active, charity_id, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase.from('draws')
      .select('*')
      .order('draw_date', { ascending: false })
      .limit(10),
    supabase.from('charities').select('*'),
  ])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0f0d', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'flex-start', marginBottom: '2rem',
          flexWrap: 'wrap', gap: '1rem',
        }}>
          <div>
            <h1 className="font-display" style={{
              fontSize: '2.5rem', fontWeight: '900', color: 'white'
            }}>
              Admin Panel ??
            </h1>
            <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
              Platform overview and management
            </p>
          </div>
          <a href="/dashboard" style={{
            display: 'inline-block',
            border: '1px solid #1e2d21',
            borderRadius: '0.75rem',
            padding: '0.5rem 1rem',
            color: '#9ca3af',
            textDecoration: 'none',
            fontSize: '0.875rem',
          }}>
            ? Back to Dashboard
          </a>
        </div>

        {/* Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}>
          {[
            { label: 'Total Members',   value: memberCount ?? 0,          emoji: '??' },
            { label: 'Total Scores',    value: scoreCount ?? 0,           emoji: '???' },
            { label: 'Charities',       value: charities?.length ?? 0,    emoji: '??' },
            { label: 'Draws Created',   value: draws?.length ?? 0,        emoji: '??' },
          ].map(s => (
            <div key={s.label} className="card" style={{
              padding: '1.25rem', textAlign: 'center'
            }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>{s.emoji}</div>
              <div className="font-display" style={{
                fontSize: '2rem', fontWeight: '900', color: '#4ade80'
              }}>
                {s.value}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.2rem' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Members Table */}
        <div className="card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #1e2d21',
            fontWeight: '600',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>Members</span>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
              {memberCount} total
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2d21' }}>
                  {['Name', 'Role', 'Subscribed', 'Joined'].map(h => (
                    <th key={h} style={{
                      textAlign: 'left',
                      padding: '0.75rem 1.5rem',
                      fontSize: '0.7rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      fontWeight: '600',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!members?.length ? (
                  <tr>
                    <td colSpan={4} style={{
                      padding: '2rem', textAlign: 'center', color: '#6b7280'
                    }}>
                      No members yet
                    </td>
                  </tr>
                ) : members.map((m, i) => (
                  <tr key={m.id} style={{
                    borderBottom: i < members.length - 1 ? '1px solid #1e2d21' : 'none',
                  }}>
                    <td style={{ padding: '0.875rem 1.5rem', fontWeight: '500' }}>
                      {m.full_name || 'Unknown'}
                    </td>
                    <td style={{ padding: '0.875rem 1.5rem' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        backgroundColor: m.role === 'admin'
                          ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.05)',
                        color: m.role === 'admin' ? '#fbbf24' : '#9ca3af',
                        fontWeight: '600',
                      }}>
                        {m.role}
                      </span>
                    </td>
                    <td style={{ padding: '0.875rem 1.5rem' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '999px',
                        backgroundColor: m.subscription_active
                          ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.1)',
                        color: m.subscription_active ? '#4ade80' : '#f87171',
                        fontWeight: '600',
                      }}>
                        {m.subscription_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{
                      padding: '0.875rem 1.5rem',
                      color: '#6b7280', fontSize: '0.875rem'
                    }}>
                      {new Date(m.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Charities Table */}
        <div className="card" style={{ overflow: 'hidden', marginBottom: '1.5rem' }}>
          <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #1e2d21',
            fontWeight: '600',
          }}>
            Charities
          </div>
          {charities?.map((c, i) => (
            <div key={c.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderBottom: i < (charities.length - 1) ? '1px solid #1e2d21' : 'none',
            }}>
              <div>
                <div style={{ fontWeight: '500' }}>{c.name}</div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.15rem' }}>
                  {c.description}
                </div>
              </div>
              <span style={{
                fontSize: '0.75rem',
                padding: '0.2rem 0.6rem',
                borderRadius: '999px',
                backgroundColor: c.active
                  ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.1)',
                color: c.active ? '#4ade80' : '#f87171',
                fontWeight: '600',
              }}>
                {c.active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
        </div>

        {/* Draws Table */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #1e2d21',
            fontWeight: '600',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>Draws</span>
            <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>
              {draws?.length} total
            </span>
          </div>

          {!draws?.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
              No draws created yet
            </div>
          ) : draws.map((d, i) => (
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
                  {d.winning_number ? ` � Winner: #${d.winning_number}` : ''}
                </div>
              </div>
              <span style={{
                fontSize: '0.75rem',
                padding: '0.2rem 0.6rem',
                borderRadius: '999px',
                backgroundColor: d.status === 'completed'
                  ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.1)',
                color: d.status === 'completed' ? '#4ade80' : '#fbbf24',
                fontWeight: '600',
              }}>
                {d.status}
              </span>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
