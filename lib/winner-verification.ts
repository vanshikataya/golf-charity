export type VerificationStatus = 'pending' | 'approved' | 'rejected'

export type WinnerClaimRecord = {
  id: string
  user_id: string
  draw_id: string
  ticket_id: string
  match_tier: number
  prize_amount: number
  proof_path: string
  status: VerificationStatus
  notes: string | null
  admin_notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  payout_status: 'unpaid' | 'paid'
  payout_reference: string | null
  payout_at: string | null
  created_at: string
}

export function formatVerificationStatus(status: string | null | undefined) {
  if (status === 'approved') return 'Approved'
  if (status === 'rejected') return 'Rejected'
  return 'Pending review'
}

export function sanitizeUploadFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase()
}
