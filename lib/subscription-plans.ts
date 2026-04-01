export type PlanInterval = 'monthly' | 'yearly'

export type SubscriptionPlan = {
  id: PlanInterval
  name: string
  price: number
  yearlyEquivalentMonthly: number
  description: string
  badge: string
  donationCopy: string
  features: string[]
}

export const subscriptionPlans: SubscriptionPlan[] = [
  {
    id: 'monthly',
    name: 'Monthly Membership',
    price: 19,
    yearlyEquivalentMonthly: 19,
    description: 'Flexible billing with full draw eligibility every active month.',
    badge: 'Most flexible',
    donationCopy: 'GBP2 from every monthly payment is reserved for charity.',
    features: [
      'One active draw entry cycle at a time',
      'Change charity selection whenever you want',
      'Ideal for members testing the platform',
    ],
  },
  {
    id: 'yearly',
    name: 'Annual Membership',
    price: 199,
    yearlyEquivalentMonthly: 16.58,
    description: 'Best value for committed members with uninterrupted eligibility.',
    badge: 'Best value',
    donationCopy: 'GBP24 from every annual payment is reserved for charity.',
    features: [
      'Twelve months of continuous subscription status',
      'Lower effective monthly cost than monthly billing',
      'Priority for future loyalty rewards and promos',
    ],
  },
]

export function getSubscriptionPlan(planId: string | null | undefined) {
  return subscriptionPlans.find((plan) => plan.id === planId) ?? null
}
