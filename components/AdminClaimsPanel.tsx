'use client'

import { useState } from 'react'
import { triggerNotificationEvent } from '@/lib/notification-events'
import { createClient } from '@/lib/supabase/client'
import {
  formatVerificationStatus,
  type VerificationStatus,
  type WinnerClaimRecord,
} from '@/lib/winner-verification'

type AdminClaimsPanelProps = {
  initialClaims: WinnerClaimRecord[]
  claimsTableReady: boolean
}

export default function AdminClaimsPanel({
  initialClaims,
  claimsTableReady,
}: AdminClaimsPanelProps) {
  const [claims, setClaims] = useState(initialClaims)
  const [notesByClaim, setNotesByClaim] = useState<Record<string, string>>(
    Object.fromEntries(initialClaims.map((claim) => [claim.id, claim.admin_notes ?? ''])),
  )
  const [payoutRefsByClaim, setPayoutRefsByClaim] = useState<Record<string, string>>(
    Object.fromEntries(initialClaims.map((claim) => [claim.id, claim.payout_reference ?? ''])),
  )
  const [busyClaimId, setBusyClaimId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function reviewClaim(claimId: string, status: VerificationStatus) {
    const supabase = createClient()
    setBusyClaimId(claimId)
    setMessage(null)
    setError(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { error: updateError } = await supabase
      .from('winner_claims')
      .update({
        status,
        admin_notes: notesByClaim[claimId] || null,
        reviewed_at: new Date().toISOString(),
        reviewed_by: user?.id ?? null,
      })
      .eq('id', claimId)

    if (updateError) {
      setError(updateError.message)
      setBusyClaimId(null)
      return
    }

    setClaims((currentClaims) =>
      currentClaims.map((claim) =>
        claim.id === claimId
          ? {
              ...claim,
              status,
              admin_notes: notesByClaim[claimId] || null,
              reviewed_at: new Date().toISOString(),
              reviewed_by: user?.id ?? null,
            }
          : claim,
      ),
    )
    await triggerNotificationEvent({
      type: 'claim_reviewed',
      claimId,
      status,
    })
    setMessage(`Claim ${status}.`)
    setBusyClaimId(null)
  }

  async function markPaid(claimId: string) {
    const supabase = createClient()
    setBusyClaimId(claimId)
    setMessage(null)
    setError(null)

    const payoutReference = payoutRefsByClaim[claimId] || null
    const payoutAt = new Date().toISOString()

    const { error: updateError } = await supabase
      .from('winner_claims')
      .update({
        payout_status: 'paid',
        payout_reference: payoutReference,
        payout_at: payoutAt,
      })
      .eq('id', claimId)

    if (updateError) {
      setError(updateError.message)
      setBusyClaimId(null)
      return
    }

    setClaims((currentClaims) =>
      currentClaims.map((claim) =>
        claim.id === claimId
          ? {
              ...claim,
              payout_status: 'paid',
              payout_reference: payoutReference,
              payout_at: payoutAt,
            }
          : claim,
      ),
    )
    await triggerNotificationEvent({
      type: 'payout_marked_paid',
      claimId,
    })
    setMessage('Payout marked as paid.')
    setBusyClaimId(null)
  }

  async function openProof(claim: WinnerClaimRecord) {
    const supabase = createClient()
    setError(null)

    const { data, error: signedUrlError } = await supabase.storage
      .from('winner-proofs')
      .createSignedUrl(claim.proof_path, 60 * 15)

    if (signedUrlError || !data?.signedUrl) {
      setError(signedUrlError?.message ?? 'Unable to open proof file.')
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  if (!claimsTableReady) {
    return (
      <div
        className="card"
        style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: 'rgba(245,158,11,0.08)',
          borderColor: 'rgba(245,158,11,0.2)',
          color: '#fbbf24',
        }}
      >
        Winner verification tables are not available yet. Run
        `supabase/winner-verification.sql` before using this workflow.
      </div>
    )
  }

  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem' }}>Winner Verification</h2>
          <div style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Review proof uploads and approve or reject payouts.
          </div>
        </div>
        <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{claims.length} claims</div>
      </div>

      {message ? (
        <div
          style={{
            marginBottom: '1rem',
            backgroundColor: 'rgba(34,197,94,0.08)',
            border: '1px solid rgba(34,197,94,0.2)',
            color: '#86efac',
            borderRadius: '0.9rem',
            padding: '0.85rem 1rem',
          }}
        >
          {message}
        </div>
      ) : null}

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

      {!claims.length ? (
        <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>No winner claims submitted yet.</div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {claims.map((claim) => (
            <div
              key={claim.id}
              style={{
                border: '1px solid #1e2d21',
                borderRadius: '1rem',
                padding: '1rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: '600' }}>Claim #{claim.id.slice(0, 8)}</div>
                  <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.25rem' }}>
                    User: {claim.user_id}
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.15rem' }}>
                    Draw: {claim.draw_id} | Ticket: {claim.ticket_id}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor:
                      claim.status === 'approved'
                        ? 'rgba(34,197,94,0.15)'
                        : claim.status === 'rejected'
                          ? 'rgba(239,68,68,0.12)'
                          : 'rgba(245,158,11,0.12)',
                    color:
                      claim.status === 'approved'
                        ? '#4ade80'
                        : claim.status === 'rejected'
                          ? '#f87171'
                          : '#fbbf24',
                    fontWeight: '600',
                  }}
                >
                  {formatVerificationStatus(claim.status)}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '0.75rem',
                  marginTop: '1rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', textTransform: 'uppercase' }}>
                    Match tier
                  </div>
                  <div style={{ marginTop: '0.2rem' }}>{claim.match_tier}-digit</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', textTransform: 'uppercase' }}>
                    Prize amount
                  </div>
                  <div style={{ marginTop: '0.2rem' }}>GBP{Number(claim.prize_amount ?? 0).toFixed(2)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', textTransform: 'uppercase' }}>
                    Submitted
                  </div>
                  <div style={{ marginTop: '0.2rem' }}>{new Date(claim.created_at).toLocaleString()}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: '#6b7280', textTransform: 'uppercase' }}>
                    Payout
                  </div>
                  <div style={{ marginTop: '0.2rem' }}>
                    {claim.payout_status === 'paid' ? 'Paid' : 'Unpaid'}
                  </div>
                </div>
              </div>

              {claim.notes ? (
                <div style={{ marginTop: '0.9rem', color: '#d1d5db', fontSize: '0.88rem' }}>
                  Member note: {claim.notes}
                </div>
              ) : null}

              <div style={{ marginTop: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
                  Admin notes
                </label>
                <textarea
                  value={notesByClaim[claim.id] ?? ''}
                  onChange={(event) =>
                    setNotesByClaim((current) => ({
                      ...current,
                      [claim.id]: event.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Record approval details, rejection reason, or payout notes."
                />
              </div>

              <div style={{ marginTop: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
                  Payout reference
                </label>
                <input
                  value={payoutRefsByClaim[claim.id] ?? ''}
                  onChange={(event) =>
                    setPayoutRefsByClaim((current) => ({
                      ...current,
                      [claim.id]: event.target.value,
                    }))
                  }
                  placeholder="Bank transfer ref, Stripe payout id, or note"
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                <button type="button" className="btn-ghost" onClick={() => openProof(claim)}>
                  View Proof
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busyClaimId !== null}
                  onClick={() => reviewClaim(claim.id, 'approved')}
                >
                  {busyClaimId === claim.id ? 'Saving...' : 'Approve'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busyClaimId !== null}
                  onClick={() => reviewClaim(claim.id, 'rejected')}
                >
                  {busyClaimId === claim.id ? 'Saving...' : 'Reject'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busyClaimId !== null || claim.status !== 'approved' || claim.payout_status === 'paid'}
                  onClick={() => markPaid(claim.id)}
                >
                  {busyClaimId === claim.id ? 'Saving...' : claim.payout_status === 'paid' ? 'Paid' : 'Mark Paid'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
