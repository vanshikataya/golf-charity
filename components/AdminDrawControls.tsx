'use client'

import { useMemo, useState } from 'react'
import { triggerNotificationEvent } from '@/lib/notification-events'
import { createClient } from '@/lib/supabase/client'
import { generateRandomDrawNumber, getTodayDateInputValue } from '@/lib/admin-draws'
import { normalizeDrawNumber } from '@/lib/draw-engine'

type DrawRecord = {
  id: string
  draw_date: string
  total_pot: number | null
  winning_number: string | number | null
  status: string | null
}

type AdminDrawControlsProps = {
  initialDraws: DrawRecord[]
  activeMemberCount: number
}

export default function AdminDrawControls({
  initialDraws,
  activeMemberCount,
}: AdminDrawControlsProps) {
  const [draws, setDraws] = useState(initialDraws)
  const [drawDate, setDrawDate] = useState(getTodayDateInputValue())
  const [totalPot, setTotalPot] = useState('250')
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const pendingDraws = useMemo(
    () => draws.filter((draw) => draw.status === 'pending'),
    [draws],
  )

  async function createDraw() {
    const supabase = createClient()
    setBusyAction('create')
    setMessage(null)
    setError(null)

    const parsedPot = Number(totalPot)
    if (!drawDate || Number.isNaN(parsedPot) || parsedPot <= 0) {
      setError('Enter a valid draw date and total pot first.')
      setBusyAction(null)
      return
    }

    const { data, error: insertError } = await supabase
      .from('draws')
      .insert({
        draw_date: drawDate,
        total_pot: parsedPot,
        status: 'pending',
        winning_number: null,
      })
      .select('*')
      .single()

    if (insertError || !data) {
      setError(insertError?.message ?? 'Unable to create draw.')
      setBusyAction(null)
      return
    }

    setDraws((current) => [data as DrawRecord, ...current])
    setMessage('Pending draw created.')
    setBusyAction(null)
  }

  async function generateTickets(drawId: string) {
    const supabase = createClient()
    setBusyAction(`tickets-${drawId}`)
    setMessage(null)
    setError(null)

    const [{ data: activeMembers, error: membersError }, { data: existingTickets, error: ticketsError }] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('id')
          .eq('subscription_active', true),
        supabase
          .from('tickets')
          .select('user_id')
          .eq('draw_id', drawId),
      ])

    if (membersError || ticketsError) {
      setError(membersError?.message ?? ticketsError?.message ?? 'Unable to load members for ticket generation.')
      setBusyAction(null)
      return
    }

    const existingUserIds = new Set((existingTickets ?? []).map((ticket) => ticket.user_id))
    const membersToCreate = (activeMembers ?? []).filter((member) => !existingUserIds.has(member.id))

    if (!membersToCreate.length) {
      setMessage('Tickets already exist for all active members in this draw.')
      setBusyAction(null)
      return
    }

    const ticketRows = membersToCreate.map((member) => ({
      user_id: member.id,
      draw_id: drawId,
      number: generateRandomDrawNumber(),
    }))

    const { error: insertError } = await supabase.from('tickets').insert(ticketRows)

    if (insertError) {
      setError(insertError.message)
      setBusyAction(null)
      return
    }

    setMessage(`Generated ${ticketRows.length} tickets for active members.`)
    setBusyAction(null)
  }

  async function runDraw(drawId: string) {
    const supabase = createClient()
    setBusyAction(`run-${drawId}`)
    setMessage(null)
    setError(null)

    const winningNumber = generateRandomDrawNumber()

    const [{ count: ticketCount, error: ticketError }, { data: updatedDraw, error: updateError }] =
      await Promise.all([
        supabase.from('tickets').select('*', { count: 'exact', head: true }).eq('draw_id', drawId),
        supabase
          .from('draws')
          .update({
            winning_number: winningNumber,
            status: 'completed',
          })
          .eq('id', drawId)
          .select('*')
          .single(),
      ])

    if (ticketError || updateError || !updatedDraw) {
      setError(ticketError?.message ?? updateError?.message ?? 'Unable to run draw.')
      setBusyAction(null)
      return
    }

    setDraws((current) =>
      current.map((draw) => (draw.id === drawId ? (updatedDraw as DrawRecord) : draw)),
    )
    await triggerNotificationEvent({
      type: 'draw_published',
      drawId,
    })
    setMessage(
      `Draw published with winning number ${normalizeDrawNumber(winningNumber)} across ${ticketCount ?? 0} tickets.`,
    )
    setBusyAction(null)
  }

  return (
    <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h2 style={{ fontWeight: '600', fontSize: '1.1rem' }}>Draw Operations</h2>
          <div style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Create pending draws, generate tickets for active members, then run and publish the result.
          </div>
        </div>
        <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
          {activeMemberCount} active members
        </div>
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
            Draw date
          </label>
          <input type="date" value={drawDate} onChange={(event) => setDrawDate(event.target.value)} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', color: '#9ca3af', marginBottom: '0.4rem' }}>
            Total pot (GBP)
          </label>
          <input value={totalPot} onChange={(event) => setTotalPot(event.target.value)} inputMode="decimal" />
        </div>
        <div style={{ display: 'flex', alignItems: 'end' }}>
          <button type="button" className="btn-primary" onClick={createDraw} disabled={busyAction !== null}>
            {busyAction === 'create' ? 'Creating...' : 'Create Pending Draw'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '0.85rem' }}>
        {!pendingDraws.length ? (
          <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            No pending draws right now.
          </div>
        ) : (
          pendingDraws.map((draw) => (
            <div
              key={draw.id}
              style={{
                border: '1px solid #1e2d21',
                borderRadius: '0.95rem',
                padding: '1rem',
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
                  <div style={{ fontWeight: '600' }}>{draw.draw_date}</div>
                  <div style={{ color: '#9ca3af', fontSize: '0.84rem', marginTop: '0.2rem' }}>
                    Pot: GBP{Number(draw.total_pot ?? 0).toFixed(2)}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(245,158,11,0.12)',
                    color: '#fbbf24',
                    fontWeight: '600',
                  }}
                >
                  Pending
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => generateTickets(draw.id)}
                  disabled={busyAction !== null}
                >
                  {busyAction === `tickets-${draw.id}` ? 'Generating...' : 'Generate Tickets'}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => runDraw(draw.id)}
                  disabled={busyAction !== null}
                >
                  {busyAction === `run-${draw.id}` ? 'Running...' : 'Run and Publish'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
