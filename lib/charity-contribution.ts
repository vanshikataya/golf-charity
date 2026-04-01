export const MIN_CHARITY_CONTRIBUTION_PERCENT = 10
export const MAX_CHARITY_CONTRIBUTION_PERCENT = 100

export function clampCharityContributionPercent(value: number) {
  return Math.min(
    MAX_CHARITY_CONTRIBUTION_PERCENT,
    Math.max(MIN_CHARITY_CONTRIBUTION_PERCENT, Math.round(value)),
  )
}

export function formatCharityContribution(percent: number | null | undefined) {
  return `${clampCharityContributionPercent(percent ?? MIN_CHARITY_CONTRIBUTION_PERCENT)}%`
}
