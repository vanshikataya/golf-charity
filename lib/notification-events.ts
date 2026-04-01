import type { PlanInterval } from '@/lib/subscription-plans'
import type { VerificationStatus } from '@/lib/winner-verification'

export type NotificationEventPayload =
  | {
      type: 'membership_updated'
      userId: string
      planId: PlanInterval | null
      renewsAt: string | null
    }
  | {
      type: 'claim_submitted'
      claimId: string
    }
  | {
      type: 'claim_reviewed'
      claimId: string
      status: VerificationStatus
    }
  | {
      type: 'payout_marked_paid'
      claimId: string
    }
  | {
      type: 'draw_published'
      drawId: string
    }

export async function triggerNotificationEvent(payload: NotificationEventPayload) {
  try {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    console.error('Notification dispatch failed', error)
  }
}
