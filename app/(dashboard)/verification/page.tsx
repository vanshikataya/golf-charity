'use client'

import { useEffect, useMemo, useState } from 'react'
import { triggerNotificationEvent } from '@/lib/notification-events'
import { createClient } from '@/lib/supabase/client'
import { describeTicketResult, summarizePrizeTiers, type TicketLike } from '@/lib/draw-engine'
import {
  formatVerificationStatus,
  sanitizeUploadFileName,
  type WinnerClaimRecord,
} from '@/lib/winner-verification'

type DrawRecord = {
  id: string
  draw_date: string
  total_pot: number | null
  winning_number: string | number | null
  status: string | null
}

type TicketRecord = TicketLike & {
  created_at?: string | null
}

type EligibleClaim = {
  ticket: TicketRecord
  draw: DrawRecord
  matchTier: number
  prizeAmount: number
}

export default function VerificationPage() {
  const [eligibleClaims, setEligibleClaims] = useState<EligibleClaim[]>([])
  const [claims, setClaims] = useState<WinnerClaimRecord[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState('')
  const [notes, setNotes] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [claimsTableReady, setClaimsTableReady] = useState(true)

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

      const [{ data: draws }, { data: myTickets }] = await Promise.all([
        supabase
          .from('draws')
          .select('id, draw_date, total_pot, winning_number, status')
          .eq('status', 'completed')
          .not('winning_number', 'is', null)
          .order('draw_date', { ascending: false }),
        supabase
          .from('tickets')
          .select('id, user_id, draw_id, number, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ])

      const completedDraws = (draws ?? []) as DrawRecord[]
      const userTickets = (myTickets ?? []) as TicketRecord[]
      const drawIds = completedDraws.map((draw) => draw.id)

      const { data: drawTickets } = drawIds.length
        ? await supabase
            .from('tickets')
            .select('id, user_id, draw_id, number')
            .in('draw_id', drawIds)
        : { data: [] as TicketLike[] }

      const claimsResponse = await supabase
        .from('winner_claims')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (claimsResponse.error) {
        setClaimsTableReady(false)
        setClaims([])
      } else {
        setClaims((claimsResponse.data ?? []) as WinnerClaimRecord[])
      }

      const allTicketsByDraw = new Map<string, TicketLike[]>(
        completedDraws.map((draw) => [
          draw.id,
          ((drawTickets ?? []) as TicketLike[]).filter((ticket) => ticket.draw_id === draw.id),
        ]),
      )

      const eligible = userTickets.flatMap((ticket) => {
        const draw = completedDraws.find((candidate) => candidate.id === ticket.draw_id)
        if (!draw || !draw.winning_number) return []

        const result = describeTicketResult(ticket.number, draw.winning_number)
        if (!result.tier) return []

        const tierSummary = summarizePrizeTiers(draw, allTicketsByDraw.get(draw.id) ?? []).find(
          (tier) => tier.tier === result.tier,
        )

        return [
          {
            ticket,
            draw,
            matchTier: result.tier,
            prizeAmount: tierSummary?.payoutPerWinner ?? 0,
          },
        ]
      })

      setEligibleClaims(eligible)
      setSelectedTicketId((currentValue) => currentValue || eligible[0]?.ticket.id || '')
      setLoading(false)
    }

    load()
  }, [])

  const claimedTicketIds = useMemo(() => new Set(claims.map((claim) => claim.ticket_id)), [claims])
  const selectedClaim = eligibleClaims.find((item) => item.ticket.id === selectedTicketId) ?? null

  async function submitClaim(event: React.FormEvent) {
    event.preventDefault()

    const supabase = createClient()
    setSubmitting(true)
    setMessage(null)
    setError(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user || !selectedClaim || !proofFile) {
      setError('Choose a winning ticket and attach proof before submitting.')
      setSubmitting(false)
      return
    }

    const safeFileName = sanitizeUploadFileName(proofFile.name)
    const proofPath = `${user.id}/${selectedClaim.ticket.id}-${proofFile.lastModified}-${safeFileName}`

    const { error: uploadError } = await supabase.storage
      .from('winner-proofs')
      .upload(proofPath, proofFile, { upsert: false })

    if (uploadError) {
      setError(uploadError.message)
      setSubmitting(false)
      return
    }

    const { data: insertedClaim, error: insertError } = await supabase
      .from('winner_claims')
      .insert({
        user_id: user.id,
        draw_id: selectedClaim.draw.id,
        ticket_id: selectedClaim.ticket.id,
        match_tier: selectedClaim.matchTier,
        prize_amount: selectedClaim.prizeAmount,
        proof_path: proofPath,
        status: 'pending',
        notes: notes || null,
      })
      .select('*')
      .single()

    if (insertError) {
      setError(insertError.message)
      setSubmitting(false)
      return
    }

    setClaims((currentClaims) => [insertedClaim as WinnerClaimRecord, ...currentClaims])
    await triggerNotificationEvent({
      type: 'claim_submitted',
      claimId: (insertedClaim as WinnerClaimRecord).id,
    })
    setNotes('')
    setProofFile(null)
    setSelectedTicketId('')
    setMessage('Winner claim submitted. An admin can now review your proof.')
    setSubmitting(false)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading verification flow...
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
          Winner Verification
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem', maxWidth: '44rem' }}>
          Submit proof for any winning ticket, then wait for admin approval before payout.
        </p>
      </div>

      {!claimsTableReady ? (
        <div
          className="card"
          style={{
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            backgroundColor: 'rgba(245,158,11,0.08)',
            borderColor: 'rgba(245,158,11,0.2)',
            color: '#fbbf24',
          }}
        >
          Winner verification is not fully configured yet. Run `supabase/winner-verification.sql`
          and create the `winner-proofs` storage bucket before using this page.
        </div>
      ) : null}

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

      <div className="responsive-two-col">
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
            Submit Winning Proof
          </h2>

          {!eligibleClaims.length ? (
            <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              You do not have any winning tickets ready for verification yet.
            </div>
          ) : (
            <form onSubmit={submitClaim} style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
                  Winning ticket
                </label>
                <select
                  value={selectedTicketId}
                  onChange={(event) => setSelectedTicketId(event.target.value)}
                >
                  {eligibleClaims.map((item) => {
                    const alreadyClaimed = claimedTicketIds.has(item.ticket.id)
                    return (
                      <option key={item.ticket.id} value={item.ticket.id} disabled={alreadyClaimed}>
                        {item.draw.draw_date} | {item.matchTier}-digit match | GBP{item.prizeAmount.toFixed(2)}
                        {alreadyClaimed ? ' | already submitted' : ''}
                      </option>
                    )
                  })}
                </select>
              </div>

              {selectedClaim ? (
                <div
                  style={{
                    border: '1px solid rgba(34,197,94,0.2)',
                    borderRadius: '0.9rem',
                    backgroundColor: 'rgba(34,197,94,0.05)',
                    padding: '1rem',
                  }}
                >
                  <div style={{ fontWeight: '600' }}>{selectedClaim.matchTier}-digit winning ticket</div>
                  <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    Draw date: {selectedClaim.draw.draw_date}
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.15rem' }}>
                    Estimated payout: GBP{selectedClaim.prizeAmount.toFixed(2)}
                  </div>
                </div>
              ) : null}

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
                  Proof upload
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => setProofFile(event.target.files?.[0] ?? null)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
                  Notes for admin
                </label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Explain what the proof shows, or add payout details the admin should know."
                />
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={
                  submitting ||
                  !claimsTableReady ||
                  !selectedClaim ||
                  claimedTicketIds.has(selectedClaim.ticket.id) ||
                  !proofFile
                }
              >
                {submitting ? 'Submitting...' : 'Submit Verification'}
              </button>
            </form>
          )}
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
            Claim History
          </h2>

          {!claims.length ? (
            <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>No claims submitted yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  style={{
                    border: '1px solid #1e2d21',
                    borderRadius: '0.9rem',
                    padding: '0.9rem 1rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ fontWeight: '600' }}>{claim.match_tier}-digit claim</div>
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
                  <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.35rem' }}>
                    Prize: GBP{Number(claim.prize_amount ?? 0).toFixed(2)}
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.15rem' }}>
                    Submitted: {new Date(claim.created_at).toLocaleString()}
                  </div>
                  {claim.admin_notes ? (
                    <div style={{ color: '#d1d5db', fontSize: '0.84rem', marginTop: '0.5rem' }}>
                      Admin note: {claim.admin_notes}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
