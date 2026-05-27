import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10',
})

export const PLAN_LIMITS: Record<string, number> = {
  free: 3,
  starter: 50,
  pro: 500,
  enterprise: Infinity,
}

/** Create or retrieve a Stripe customer for an org */
export async function getOrCreateStripeCustomer(
  orgId: string,
  email: string,
  orgName: string
): Promise<string> {
  // Check if customer already exists via metadata search
  const existing = await stripe.customers.search({
    query: `metadata['org_id']:'${orgId}'`,
    limit: 1,
  })

  if (existing.data.length > 0) return existing.data[0].id

  const customer = await stripe.customers.create({
    email,
    name: orgName,
    metadata: { org_id: orgId },
  })

  return customer.id
}

/** Create a Stripe Checkout session for subscription upgrade */
export async function createCheckoutSession({
  customerId,
  priceId,
  orgId,
  successUrl,
  cancelUrl,
}: {
  customerId: string
  priceId: string
  orgId: string
  successUrl: string
  cancelUrl: string
}): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    subscription_data: {
      metadata: { org_id: orgId },
      trial_period_days: 14,
    },
    allow_promotion_codes: true,
  })

  return session.url!
}

/** Create a Stripe Customer Portal session for subscription management */
export async function createPortalSession(
  customerId: string,
  returnUrl: string
): Promise<string> {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })
  return session.url
}

/** Map a Stripe price ID to a plan name */
export function getPlanFromPriceId(priceId: string): string {
  const map: Record<string, string> = {
    [process.env.STRIPE_PRICE_STARTER!]: 'starter',
    [process.env.STRIPE_PRICE_PRO!]: 'pro',
  }
  return map[priceId] ?? 'free'
}
