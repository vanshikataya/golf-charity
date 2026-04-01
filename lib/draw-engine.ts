export type PrizeTier = 5 | 4 | 3

export type TicketLike = {
  id: string
  number: string | number | null
  user_id?: string | null
  draw_id?: string | null
}

export type DrawLike = {
  id: string
  total_pot: number | null
  winning_number: string | number | null
  status?: string | null
}

export type PrizeTierSummary = {
  tier: PrizeTier
  matchCount: number
  percentage: number
  poolAmount: number
  winners: number
  payoutPerWinner: number
}

export const DRAW_NUMBER_LENGTH = 5

export const PRIZE_SPLITS: Record<PrizeTier, number> = {
  5: 0.4,
  4: 0.35,
  3: 0.25,
}

export function normalizeDrawNumber(value: string | number | null | undefined) {
  const digits = String(value ?? '')
    .replace(/\D/g, '')
    .slice(-DRAW_NUMBER_LENGTH)

  return digits.padStart(DRAW_NUMBER_LENGTH, '0')
}

export function countTrailingMatchDigits(
  ticketNumber: string | number | null | undefined,
  winningNumber: string | number | null | undefined,
) {
  const ticket = normalizeDrawNumber(ticketNumber)
  const winning = normalizeDrawNumber(winningNumber)

  let matches = 0
  for (let index = DRAW_NUMBER_LENGTH - 1; index >= 0; index -= 1) {
    if (ticket[index] !== winning[index]) {
      break
    }
    matches += 1
  }

  return matches
}

export function getPrizeTier(matchDigits: number): PrizeTier | null {
  if (matchDigits >= 5) return 5
  if (matchDigits === 4) return 4
  if (matchDigits === 3) return 3
  return null
}

export function summarizePrizeTiers(draw: DrawLike, tickets: TicketLike[]): PrizeTierSummary[] {
  const totalPot = Number(draw.total_pot ?? 0)
  const tierWinners: Record<PrizeTier, number> = { 5: 0, 4: 0, 3: 0 }

  for (const ticket of tickets) {
    const tier = getPrizeTier(countTrailingMatchDigits(ticket.number, draw.winning_number))
    if (tier) {
      tierWinners[tier] += 1
    }
  }

  return ([5, 4, 3] as PrizeTier[]).map((tier) => {
    const poolAmount = Number((totalPot * PRIZE_SPLITS[tier]).toFixed(2))
    const winners = tierWinners[tier]

    return {
      tier,
      matchCount: tier,
      percentage: PRIZE_SPLITS[tier],
      poolAmount,
      winners,
      payoutPerWinner: winners ? Number((poolAmount / winners).toFixed(2)) : 0,
    }
  })
}

export function describeTicketResult(
  ticketNumber: string | number | null | undefined,
  winningNumber: string | number | null | undefined,
) {
  const matchDigits = countTrailingMatchDigits(ticketNumber, winningNumber)
  const tier = getPrizeTier(matchDigits)

  return {
    normalizedTicket: normalizeDrawNumber(ticketNumber),
    normalizedWinningNumber: normalizeDrawNumber(winningNumber),
    matchDigits,
    tier,
    isWinner: tier !== null,
  }
}
