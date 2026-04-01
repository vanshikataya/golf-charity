'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  countTrailingMatchDigits,
  describeTicketResult,
  normalizeDrawNumber,
  summarizePrizeTiers,
  type TicketLike,
} from '@/lib/draw-engine'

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

export default function DrawPage() {
  const [draws, setDraws] = useState<DrawRecord[]>([])
  const [myTickets, setMyTickets] = useState<TicketRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { data: drawRows } = await supabase
        .from('draws')
        .select('id, draw_date, total_pot, winning_number, status')
        .order('draw_date', { ascending: false })
        .limit(5)

      setDraws((drawRows ?? []) as DrawRecord[])

      if (user) {
        const { data: ticketRows } = await supabase
          .from('tickets')
          .select('id, user_id, draw_id, number, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        setMyTickets((ticketRows ?? []) as TicketRecord[])
      }

      setLoading(false)
    }

    load()
  }, [])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: '#6b7280' }}>
        Loading draw info...
      </div>
    )
  }

  const latestCompletedDraw = draws.find((draw) => draw.status === 'completed' && draw.winning_number)
  const latestCompletedTickets = latestCompletedDraw
    ? myTickets.filter((ticket) => ticket.draw_id === latestCompletedDraw.id)
    : []

  const latestPrizeTiers = latestCompletedDraw
    ? summarizePrizeTiers(latestCompletedDraw, latestCompletedTickets)
    : []

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="font-display" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'white' }}>
          Prize Draw
        </h1>
        <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>
          Weekly draws now use 5, 4, and 3 trailing-number matches with tiered prize pools.
        </p>
      </div>

      <div
        className="card"
        style={{
          padding: '1.5rem',
          marginBottom: '1.5rem',
          borderColor: 'rgba(34,197,94,0.2)',
          backgroundColor: 'rgba(34,197,94,0.05)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#86efac' }}>
              Prize split
            </div>
            <div className="font-display" style={{ fontSize: '1.6rem', marginTop: '0.35rem' }}>
              40% / 35% / 25%
            </div>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              Shared between 5-digit, 4-digit, and 3-digit winners.
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#86efac' }}>
              Match rule
            </div>
            <div className="font-display" style={{ fontSize: '1.6rem', marginTop: '0.35rem' }}>
              Trailing digits
            </div>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              Example: ticket `12345` matches draw `98345` for a 3-digit win.
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#86efac' }}>
              Ticket format
            </div>
            <div className="font-display" style={{ fontSize: '1.6rem', marginTop: '0.35rem' }}>
              5 digits
            </div>
            <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              Stored values are normalized to `00000` style numbers for draw matching.
            </div>
          </div>
        </div>
      </div>

      {latestCompletedDraw ? (
        <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '1rem',
              marginBottom: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '0.25rem' }}>
                Latest Completed Draw
              </h2>
              <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
                {latestCompletedDraw.draw_date}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="font-display" style={{ fontSize: '2rem', color: '#4ade80' }}>
                {normalizeDrawNumber(latestCompletedDraw.winning_number)}
              </div>
              <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                Winning number
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
            }}
          >
            {latestPrizeTiers.map((tier) => (
              <div key={tier.tier} style={{ border: '1px solid #1e2d21', borderRadius: '0.9rem', padding: '1rem' }}>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6b7280' }}>
                  {tier.matchCount}-digit match
                </div>
                <div className="font-display" style={{ fontSize: '1.5rem', color: '#fbbf24', marginTop: '0.3rem' }}>
                  GBP{tier.poolAmount.toFixed(2)}
                </div>
                <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.35rem' }}>
                  {Math.round(tier.percentage * 100)}% of the pot
                </div>
                <div style={{ color: '#d1d5db', fontSize: '0.88rem', marginTop: '0.75rem' }}>
                  Winners: {tier.winners}
                </div>
                <div style={{ color: '#d1d5db', fontSize: '0.88rem', marginTop: '0.2rem' }}>
                  Per winner: GBP{tier.payoutPerWinner.toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          {latestCompletedTickets.some((ticket) =>
            describeTicketResult(ticket.number, latestCompletedDraw.winning_number).tier,
          ) ? (
            <div
              style={{
                marginTop: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid #1e2d21',
              }}
            >
              <Link href="/verification" className="btn-primary" style={{ textDecoration: 'none' }}>
                Submit Winning Proof
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '1rem' }}>
          My Tickets
        </h2>

        {!myTickets.length ? (
          <div
            style={{
              backgroundColor: 'rgba(245,158,11,0.08)',
              border: '1px solid rgba(245,158,11,0.2)',
              borderRadius: '0.75rem',
              padding: '1rem 1.25rem',
              color: '#fbbf24',
              fontSize: '0.875rem',
            }}
          >
            No tickets yet. Active members receive tickets when a draw is created.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {myTickets.map((ticket) => {
              const relatedDraw = draws.find((draw) => draw.id === ticket.draw_id)
              const result = relatedDraw?.winning_number
                ? describeTicketResult(ticket.number, relatedDraw.winning_number)
                : null

              return (
                <div
                  key={ticket.id}
                  style={{
                    border: '1px solid #1e2d21',
                    borderRadius: '0.9rem',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontSize: '1.4rem', color: '#4ade80' }}>
                      {normalizeDrawNumber(ticket.number)}
                    </div>
                    <div style={{ color: '#6b7280', fontSize: '0.82rem', marginTop: '0.2rem' }}>
                      {relatedDraw ? `Draw: ${relatedDraw.draw_date}` : 'Awaiting draw assignment'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    {!relatedDraw?.winning_number ? (
                      <div style={{ color: '#fbbf24', fontSize: '0.85rem' }}>Pending draw result</div>
                    ) : result?.tier ? (
                      <>
                        <div style={{ color: '#4ade80', fontWeight: '600', fontSize: '0.9rem' }}>
                          {result.tier}-digit winner
                        </div>
                        <div style={{ color: '#9ca3af', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                          Matched {result.matchDigits} trailing digits
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>No prize</div>
                        <div style={{ color: '#6b7280', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                          Matched {countTrailingMatchDigits(ticket.number, relatedDraw.winning_number)} trailing digits
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #1e2d21',
            fontWeight: '600',
          }}
        >
          Recent Draws
        </div>

        {!draws.length ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
            No draws have been run yet.
          </div>
        ) : (
          draws.map((draw, index) => {
            const drawTickets = myTickets.filter((ticket) => ticket.draw_id === draw.id)
            const prizeTiers = draw.winning_number ? summarizePrizeTiers(draw, drawTickets) : []

            return (
              <div
                key={draw.id}
                style={{
                  padding: '1rem 1.5rem',
                  borderBottom: index < draws.length - 1 ? '1px solid #1e2d21' : 'none',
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
                    <div style={{ fontWeight: '500' }}>{draw.draw_date}</div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.2rem' }}>
                      Pot: GBP{Number(draw.total_pot ?? 0).toFixed(2)}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.15rem' }}>
                      Winning number:{' '}
                      {draw.winning_number ? normalizeDrawNumber(draw.winning_number) : 'Pending'}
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
                    {draw.status ?? 'pending'}
                  </span>
                </div>

                {prizeTiers.length ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: '0.75rem',
                      marginTop: '1rem',
                    }}
                  >
                    {prizeTiers.map((tier) => (
                      <div key={tier.tier} style={{ backgroundColor: '#0d1610', borderRadius: '0.8rem', padding: '0.8rem 0.9rem' }}>
                        <div style={{ fontSize: '0.74rem', color: '#6b7280', textTransform: 'uppercase' }}>
                          {tier.tier}-digit tier
                        </div>
                        <div style={{ color: '#fbbf24', fontWeight: '600', marginTop: '0.25rem' }}>
                          GBP{tier.poolAmount.toFixed(2)}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                          {tier.winners} of your tickets in tier
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
