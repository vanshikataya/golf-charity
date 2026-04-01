import { NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/admin-auth'
import type { NotificationEventPayload } from '@/lib/notification-events'
import { dispatchNotificationEvent } from '@/lib/notifications'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

async function getAuthenticatedUserId() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user?.id ?? null
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as NotificationEventPayload
    const userId = await getAuthenticatedUserId()

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (payload.type === 'membership_updated') {
      if (payload.userId !== userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    if (payload.type === 'claim_submitted') {
      const admin = createAdminClient()
      const { data: claim } = await admin
        .from('winner_claims')
        .select('user_id')
        .eq('id', payload.claimId)
        .maybeSingle()

      if (!claim || claim.user_id !== userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    if (
      payload.type === 'claim_reviewed' ||
      payload.type === 'payout_marked_paid' ||
      payload.type === 'draw_published'
    ) {
      const adminCheck = await requireAdminUser()
      if (!adminCheck.ok) {
        return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status })
      }
    }

    const result = await dispatchNotificationEvent(payload)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unable to send notifications.',
      },
      { status: 500 },
    )
  }
}
