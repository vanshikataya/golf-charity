'use client'

import { useState } from 'react'
import { clampCharityContributionPercent, formatCharityContribution } from '@/lib/charity-contribution'

type Member = {
  id: string
  full_name: string | null
  role: string
  subscription_active: boolean
  charity_id: string | null
  charity_contribution_percent: number
  created_at: string
}

type ScoreRow = {
  id: string
  user_id: string
  score: number
  course: string | null
  played_at: string
  created_at: string
}

type Charity = {
  id: string
  name: string
  description: string
  active: boolean
}

type Props = {
  initialMembers: Member[]
  initialScores: ScoreRow[]
  initialCharities: Charity[]
}

export default function AdminManagementPanel({
  initialMembers,
  initialScores,
  initialCharities,
}: Props) {
  const [members, setMembers] = useState(initialMembers)
  const [scores, setScores] = useState(initialScores)
  const [charities, setCharities] = useState(initialCharities)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [newCharity, setNewCharity] = useState({
    name: '',
    description: '',
    active: true,
  })

  async function saveMember(member: Member) {
    setBusyKey(`member-${member.id}`)
    setMessage(null)
    setError(null)

    const response = await fetch(`/api/admin/members/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: member.full_name,
        role: member.role,
        subscription_active: member.subscription_active,
        charity_contribution_percent: clampCharityContributionPercent(member.charity_contribution_percent),
      }),
    })

    const result = (await response.json()) as { member?: Member; error?: string }
    if (!response.ok || !result.member) {
      setError(result.error ?? 'Unable to update member.')
      setBusyKey(null)
      return
    }

    setMembers((current) => current.map((item) => (item.id === result.member?.id ? result.member : item)))
    setMessage('Member updated.')
    setBusyKey(null)
  }

  async function saveScore(scoreRow: ScoreRow) {
    setBusyKey(`score-${scoreRow.id}`)
    setMessage(null)
    setError(null)

    const response = await fetch(`/api/admin/scores/${scoreRow.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        score: scoreRow.score,
        course: scoreRow.course,
        played_at: scoreRow.played_at,
      }),
    })

    const result = (await response.json()) as { score?: ScoreRow; error?: string }
    if (!response.ok || !result.score) {
      setError(result.error ?? 'Unable to update score.')
      setBusyKey(null)
      return
    }

    setScores((current) => current.map((item) => (item.id === result.score?.id ? result.score : item)))
    setMessage('Score updated.')
    setBusyKey(null)
  }

  async function deleteScore(id: string) {
    setBusyKey(`score-delete-${id}`)
    setMessage(null)
    setError(null)

    const response = await fetch(`/api/admin/scores/${id}`, { method: 'DELETE' })
    const result = (await response.json()) as { deleted?: boolean; error?: string }

    if (!response.ok || !result.deleted) {
      setError(result.error ?? 'Unable to delete score.')
      setBusyKey(null)
      return
    }

    setScores((current) => current.filter((item) => item.id !== id))
    setMessage('Score deleted.')
    setBusyKey(null)
  }

  async function saveCharity(charity: Charity) {
    setBusyKey(`charity-${charity.id}`)
    setMessage(null)
    setError(null)

    const response = await fetch(`/api/admin/charities/${charity.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: charity.name,
        description: charity.description,
        active: charity.active,
      }),
    })

    const result = (await response.json()) as { charity?: Charity; error?: string }
    if (!response.ok || !result.charity) {
      setError(result.error ?? 'Unable to update charity.')
      setBusyKey(null)
      return
    }

    setCharities((current) => current.map((item) => (item.id === result.charity?.id ? result.charity : item)))
    setMessage('Charity updated.')
    setBusyKey(null)
  }

  async function addCharity() {
    setBusyKey('charity-new')
    setMessage(null)
    setError(null)

    const response = await fetch('/api/admin/charities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCharity),
    })

    const result = (await response.json()) as { charity?: Charity; error?: string }
    if (!response.ok || !result.charity) {
      setError(result.error ?? 'Unable to add charity.')
      setBusyKey(null)
      return
    }

    setCharities((current) => [result.charity!, ...current])
    setNewCharity({ name: '', description: '', active: true })
    setMessage('Charity created.')
    setBusyKey(null)
  }

  async function deleteCharity(id: string) {
    setBusyKey(`charity-delete-${id}`)
    setMessage(null)
    setError(null)

    const response = await fetch(`/api/admin/charities/${id}`, { method: 'DELETE' })
    const result = (await response.json()) as { deleted?: boolean; error?: string }

    if (!response.ok || !result.deleted) {
      setError(result.error ?? 'Unable to delete charity.')
      setBusyKey(null)
      return
    }

    setCharities((current) => current.filter((item) => item.id !== id))
    setMessage('Charity deleted.')
    setBusyKey(null)
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '1.5rem' }}>
      {message ? (
        <div className="card" style={{ padding: '1rem 1.25rem', borderColor: 'rgba(34,197,94,0.25)', color: '#86efac' }}>
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="card" style={{ padding: '1rem 1.25rem', borderColor: 'rgba(248,113,113,0.25)', color: '#fca5a5' }}>
          {error}
        </div>
      ) : null}

      <div className="card" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Member Management</h2>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {members.map((member) => (
            <div key={member.id} style={{ border: '1px solid #1e2d21', borderRadius: '1rem', padding: '1rem' }}>
              <div className="responsive-two-col">
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <input
                    value={member.full_name ?? ''}
                    onChange={(event) =>
                      setMembers((current) =>
                        current.map((item) =>
                          item.id === member.id ? { ...item, full_name: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Full name"
                  />
                  <select
                    value={member.role}
                    onChange={(event) =>
                      setMembers((current) =>
                        current.map((item) =>
                          item.id === member.id ? { ...item, role: event.target.value } : item,
                        ),
                      )
                    }
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={member.charity_contribution_percent}
                    onChange={(event) =>
                      setMembers((current) =>
                        current.map((item) =>
                          item.id === member.id
                            ? {
                                ...item,
                                charity_contribution_percent: clampCharityContributionPercent(
                                  Number(event.target.value),
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d1d5db', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      checked={member.subscription_active}
                      onChange={(event) =>
                        setMembers((current) =>
                          current.map((item) =>
                            item.id === member.id
                              ? { ...item, subscription_active: event.target.checked }
                              : item,
                          ),
                        )
                      }
                      style={{ width: 'auto' }}
                    />
                    Subscription active
                  </label>
                </div>
              </div>
              <div className="responsive-actions" style={{ marginTop: '1rem' }}>
                <span style={{ color: '#6b7280', fontSize: '0.82rem' }}>
                  {formatCharityContribution(member.charity_contribution_percent)} contribution
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => saveMember(member)}
                  disabled={busyKey !== null}
                >
                  {busyKey === `member-${member.id}` ? 'Saving...' : 'Save Member'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Score Management</h2>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {scores.map((scoreRow) => (
            <div key={scoreRow.id} style={{ border: '1px solid #1e2d21', borderRadius: '1rem', padding: '1rem' }}>
              <div className="responsive-two-col">
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <input
                    type="number"
                    min={1}
                    max={45}
                    value={scoreRow.score}
                    onChange={(event) =>
                      setScores((current) =>
                        current.map((item) =>
                          item.id === scoreRow.id ? { ...item, score: Number(event.target.value) } : item,
                        ),
                      )
                    }
                  />
                  <input
                    value={scoreRow.course ?? ''}
                    onChange={(event) =>
                      setScores((current) =>
                        current.map((item) =>
                          item.id === scoreRow.id ? { ...item, course: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Course"
                  />
                </div>
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <input
                    type="date"
                    value={String(scoreRow.played_at).slice(0, 10)}
                    onChange={(event) =>
                      setScores((current) =>
                        current.map((item) =>
                          item.id === scoreRow.id ? { ...item, played_at: event.target.value } : item,
                        ),
                      )
                    }
                  />
                  <div style={{ color: '#6b7280', fontSize: '0.82rem' }}>User: {scoreRow.user_id}</div>
                </div>
              </div>
              <div className="responsive-actions" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => saveScore(scoreRow)}
                  disabled={busyKey !== null}
                >
                  {busyKey === `score-${scoreRow.id}` ? 'Saving...' : 'Save Score'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => deleteScore(scoreRow.id)}
                  disabled={busyKey !== null}
                >
                  {busyKey === `score-delete-${scoreRow.id}` ? 'Deleting...' : 'Delete Score'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>Charity Management</h2>

        <div className="responsive-two-col" style={{ marginBottom: '1rem' }}>
          <input
            value={newCharity.name}
            onChange={(event) => setNewCharity((current) => ({ ...current, name: event.target.value }))}
            placeholder="Charity name"
          />
          <input
            value={newCharity.description}
            onChange={(event) => setNewCharity((current) => ({ ...current, description: event.target.value }))}
            placeholder="Charity description"
          />
        </div>
        <div className="responsive-actions" style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d1d5db', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={newCharity.active}
              onChange={(event) => setNewCharity((current) => ({ ...current, active: event.target.checked }))}
              style={{ width: 'auto' }}
            />
            Active
          </label>
          <button type="button" className="btn-primary" onClick={addCharity} disabled={busyKey !== null || !newCharity.name.trim()}>
            {busyKey === 'charity-new' ? 'Adding...' : 'Add Charity'}
          </button>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          {charities.map((charity) => (
            <div key={charity.id} style={{ border: '1px solid #1e2d21', borderRadius: '1rem', padding: '1rem' }}>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <input
                  value={charity.name}
                  onChange={(event) =>
                    setCharities((current) =>
                      current.map((item) =>
                        item.id === charity.id ? { ...item, name: event.target.value } : item,
                      ),
                    )
                  }
                />
                <textarea
                  rows={3}
                  value={charity.description}
                  onChange={(event) =>
                    setCharities((current) =>
                      current.map((item) =>
                        item.id === charity.id ? { ...item, description: event.target.value } : item,
                      ),
                    )
                  }
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d1d5db', fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={charity.active}
                    onChange={(event) =>
                      setCharities((current) =>
                        current.map((item) =>
                          item.id === charity.id ? { ...item, active: event.target.checked } : item,
                        ),
                      )
                    }
                    style={{ width: 'auto' }}
                  />
                  Active charity
                </label>
              </div>
              <div className="responsive-actions" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => saveCharity(charity)}
                  disabled={busyKey !== null}
                >
                  {busyKey === `charity-${charity.id}` ? 'Saving...' : 'Save Charity'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => deleteCharity(charity.id)}
                  disabled={busyKey !== null}
                >
                  {busyKey === `charity-delete-${charity.id}` ? 'Deleting...' : 'Delete Charity'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
