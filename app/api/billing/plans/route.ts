import { NextResponse } from 'next/server'

/**
 * GET /api/billing/plans
 * Returns Stripe price IDs from server env — safe, never exposes secret keys.
 * Client pages call this to get price IDs before initiating checkout.
 */
export async function GET() {
  return NextResponse.json({
    starter: process.env.STRIPE_PRICE_STARTER ?? null,
    pro: process.env.STRIPE_PRICE_PRO ?? null,
  })
}
