import { emailNotificationsEnabled, sendEmail } from '@/lib/email'
import type { NotificationEventPayload } from '@/lib/notification-events'
import { normalizeDrawNumber } from '@/lib/draw-engine'
import { getSubscriptionPlan } from '@/lib/subscription-plans'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatVerificationStatus } from '@/lib/winner-verification'

type Recipient = {
  id: string
  email: string
  fullName: string | null
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
}

function formatDisplayName(recipient: Recipient) {
  return recipient.fullName?.trim() || 'there'
}

async function getRecipient(userId: string): Promise<Recipient | null> {
  const admin = createAdminClient()
  const [{ data: profile }, { data: authUser, error: authError }] = await Promise.all([
    admin.from('profiles').select('full_name').eq('id', userId).maybeSingle(),
    admin.auth.admin.getUserById(userId),
  ])

  if (authError || !authUser.user?.email) {
    return null
  }

  return {
    id: userId,
    email: authUser.user.email,
    fullName: profile?.full_name ?? null,
  }
}

async function getAdminRecipients() {
  const admin = createAdminClient()
  const { data: adminProfiles } = await admin.from('profiles').select('id').eq('role', 'admin')

  if (!adminProfiles?.length) {
    return []
  }

  const recipients = await Promise.all(adminProfiles.map((profile) => getRecipient(profile.id)))
  return recipients.filter((recipient): recipient is Recipient => Boolean(recipient))
}

async function sendToRecipients(
  recipients: Recipient[],
  buildMessage: (recipient: Recipient) => {
    subject: string
    html: string
    text: string
  },
) {
  if (!recipients.length || !emailNotificationsEnabled()) {
    return { attempted: recipients.length, sent: 0, skipped: true as const }
  }

  const results = await Promise.allSettled(
    recipients.map(async (recipient) => {
      const message = buildMessage(recipient)
      return sendEmail({
        to: recipient.email,
        subject: message.subject,
        html: message.html,
        text: message.text,
      })
    }),
  )

  return {
    attempted: recipients.length,
    sent: results.filter((result) => result.status === 'fulfilled').length,
    skipped: false as const,
  }
}

async function notifyMembershipUpdated(payload: Extract<NotificationEventPayload, { type: 'membership_updated' }>) {
  const recipient = await getRecipient(payload.userId)
  if (!recipient) return { attempted: 0, sent: 0, skipped: true as const }

  const plan = getSubscriptionPlan(payload.planId)
  const appUrl = getAppUrl()
  const statusLabel = plan ? `${plan.name} is now active` : 'Your membership is now paused'
  const renewalCopy =
    plan && payload.renewsAt
      ? `Renewal date: ${new Date(payload.renewsAt).toLocaleDateString()}.`
      : 'You can return any time to reactivate your membership.'

  return sendToRecipients([recipient], (currentRecipient) => ({
    subject: plan ? `Membership updated: ${plan.name}` : 'Membership paused',
    text: `Hi ${formatDisplayName(currentRecipient)},\n\n${statusLabel}.\n${renewalCopy}\n\nManage membership: ${appUrl}/subscription`,
    html: `<p>Hi ${escapeHtml(formatDisplayName(currentRecipient))},</p><p>${escapeHtml(statusLabel)}.</p><p>${escapeHtml(renewalCopy)}</p><p><a href="${appUrl}/subscription">Manage membership</a></p>`,
  }))
}

async function notifyClaimSubmitted(payload: Extract<NotificationEventPayload, { type: 'claim_submitted' }>) {
  const admin = createAdminClient()
  const { data: claim } = await admin
    .from('winner_claims')
    .select('id, user_id, draw_id, ticket_id, match_tier, prize_amount, created_at')
    .eq('id', payload.claimId)
    .maybeSingle()

  if (!claim) return { attempted: 0, sent: 0, skipped: true as const }

  const [claimant, admins] = await Promise.all([getRecipient(claim.user_id), getAdminRecipients()])
  const appUrl = getAppUrl()
  const claimantLabel = claimant?.fullName || claimant?.email || claim.user_id

  return sendToRecipients(admins, (recipient) => ({
    subject: `New winner claim submitted`,
    text: `Hi ${formatDisplayName(recipient)},\n\n${claimantLabel} submitted a ${claim.match_tier}-digit winner claim for GBP${Number(claim.prize_amount ?? 0).toFixed(2)}.\n\nReview it here: ${appUrl}/admin`,
    html: `<p>Hi ${escapeHtml(formatDisplayName(recipient))},</p><p>${escapeHtml(claimantLabel)} submitted a ${claim.match_tier}-digit winner claim for GBP${Number(claim.prize_amount ?? 0).toFixed(2)}.</p><p><a href="${appUrl}/admin">Review the claim</a></p>`,
  }))
}

async function notifyClaimReviewed(payload: Extract<NotificationEventPayload, { type: 'claim_reviewed' }>) {
  const admin = createAdminClient()
  const { data: claim } = await admin
    .from('winner_claims')
    .select('id, user_id, match_tier, prize_amount, admin_notes, status')
    .eq('id', payload.claimId)
    .maybeSingle()

  if (!claim) return { attempted: 0, sent: 0, skipped: true as const }

  const recipient = await getRecipient(claim.user_id)
  if (!recipient) return { attempted: 0, sent: 0, skipped: true as const }

  const appUrl = getAppUrl()
  const statusLabel = formatVerificationStatus(payload.status)
  const notes = claim.admin_notes?.trim()

  return sendToRecipients([recipient], (currentRecipient) => ({
    subject: `Winner claim ${statusLabel.toLowerCase()}`,
    text: `Hi ${formatDisplayName(currentRecipient)},\n\nYour ${claim.match_tier}-digit winner claim for GBP${Number(claim.prize_amount ?? 0).toFixed(2)} is now ${statusLabel.toLowerCase()}.\n${notes ? `\nAdmin notes: ${notes}\n` : '\n'}\nView claim history: ${appUrl}/verification`,
    html: `<p>Hi ${escapeHtml(formatDisplayName(currentRecipient))},</p><p>Your ${claim.match_tier}-digit winner claim for GBP${Number(claim.prize_amount ?? 0).toFixed(2)} is now <strong>${escapeHtml(statusLabel.toLowerCase())}</strong>.</p>${notes ? `<p>Admin notes: ${escapeHtml(notes)}</p>` : ''}<p><a href="${appUrl}/verification">View claim history</a></p>`,
  }))
}

async function notifyPayoutMarkedPaid(payload: Extract<NotificationEventPayload, { type: 'payout_marked_paid' }>) {
  const admin = createAdminClient()
  const { data: claim } = await admin
    .from('winner_claims')
    .select('id, user_id, match_tier, prize_amount, payout_reference')
    .eq('id', payload.claimId)
    .maybeSingle()

  if (!claim) return { attempted: 0, sent: 0, skipped: true as const }

  const recipient = await getRecipient(claim.user_id)
  if (!recipient) return { attempted: 0, sent: 0, skipped: true as const }

  const appUrl = getAppUrl()
  const referenceCopy = claim.payout_reference?.trim()
    ? `Reference: ${claim.payout_reference.trim()}.`
    : 'Your payout has been recorded as complete.'

  return sendToRecipients([recipient], (currentRecipient) => ({
    subject: 'Prize payout completed',
    text: `Hi ${formatDisplayName(currentRecipient)},\n\nYour payout for the ${claim.match_tier}-digit winning claim has been marked paid.\n${referenceCopy}\n\nView details: ${appUrl}/verification`,
    html: `<p>Hi ${escapeHtml(formatDisplayName(currentRecipient))},</p><p>Your payout for the ${claim.match_tier}-digit winning claim has been marked paid.</p><p>${escapeHtml(referenceCopy)}</p><p><a href="${appUrl}/verification">View payout details</a></p>`,
  }))
}

async function notifyDrawPublished(payload: Extract<NotificationEventPayload, { type: 'draw_published' }>) {
  const admin = createAdminClient()
  const [{ data: draw }, { data: tickets }] = await Promise.all([
    admin
      .from('draws')
      .select('id, draw_date, total_pot, winning_number, status')
      .eq('id', payload.drawId)
      .maybeSingle(),
    admin
      .from('tickets')
      .select('user_id, number')
      .eq('draw_id', payload.drawId),
  ])

  if (!draw || !draw.winning_number || !tickets?.length) {
    return { attempted: 0, sent: 0, skipped: true as const }
  }

  const uniqueUserIds = [...new Set(tickets.map((ticket) => ticket.user_id))]
  const recipients = (
    await Promise.all(uniqueUserIds.map((userId) => getRecipient(userId)))
  ).filter((recipient): recipient is Recipient => Boolean(recipient))
  const ticketsByUser = new Map<string, string[]>(
    uniqueUserIds.map((userId) => [
      userId,
      tickets
        .filter((ticket) => ticket.user_id === userId)
        .map((ticket) => normalizeDrawNumber(ticket.number)),
    ]),
  )
  const appUrl = getAppUrl()
  const winningNumber = normalizeDrawNumber(draw.winning_number)

  return sendToRecipients(recipients, (recipient) => {
    const ticketList = ticketsByUser.get(recipient.id) ?? []
    return {
      subject: `Draw results published for ${draw.draw_date}`,
      text: `Hi ${formatDisplayName(recipient)},\n\nThe draw for ${draw.draw_date} has been published.\nWinning number: ${winningNumber}\nYour ticket${ticketList.length === 1 ? '' : 's'}: ${ticketList.join(', ')}\n\nCheck results: ${appUrl}/draw`,
      html: `<p>Hi ${escapeHtml(formatDisplayName(recipient))},</p><p>The draw for ${escapeHtml(draw.draw_date)} has been published.</p><p><strong>Winning number:</strong> ${escapeHtml(winningNumber)}</p><p><strong>Your ticket${ticketList.length === 1 ? '' : 's'}:</strong> ${escapeHtml(ticketList.join(', '))}</p><p><a href="${appUrl}/draw">Check your draw results</a></p>`,
    }
  })
}

export async function dispatchNotificationEvent(payload: NotificationEventPayload) {
  switch (payload.type) {
    case 'membership_updated':
      return notifyMembershipUpdated(payload)
    case 'claim_submitted':
      return notifyClaimSubmitted(payload)
    case 'claim_reviewed':
      return notifyClaimReviewed(payload)
    case 'payout_marked_paid':
      return notifyPayoutMarkedPaid(payload)
    case 'draw_published':
      return notifyDrawPublished(payload)
    default:
      return { attempted: 0, sent: 0, skipped: true as const }
  }
}
