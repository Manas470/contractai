import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createCheckoutSession, createPortalSession, getOrCreateStripeCustomer } from '@/lib/stripe/client'
import { z } from 'zod'

const createSessionSchema = z.object({
  priceId: z.string().optional(),
  action: z.enum(['checkout', 'portal']),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { priceId, action } = createSessionSchema.parse(body)

    // Get org + subscription info
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id, organizations(name, stripe_customer_id)')
      .eq('user_id', user.id)
      .single()

    if (!membership) return NextResponse.json({ error: 'No organization found' }, { status: 404 })

    const org = (membership as any).organizations
    const appUrl = process.env.NEXT_PUBLIC_APP_URL!

    // Get or create Stripe customer
    let customerId = org.stripe_customer_id as string | null
    if (!customerId) {
      customerId = await getOrCreateStripeCustomer(
        membership.org_id,
        user.email!,
        org.name
      )
      // Save customer ID to org
      await supabase
        .from('organizations')
        .update({ stripe_customer_id: customerId })
        .eq('id', membership.org_id)
    }

    let url: string

    if (action === 'checkout' && priceId) {
      url = await createCheckoutSession({
        customerId,
        priceId,
        orgId: membership.org_id,
        successUrl: `${appUrl}/dashboard/billing?success=true`,
        cancelUrl: `${appUrl}/dashboard/billing`,
      })
    } else if (action === 'portal') {
      // Guard: portal requires an existing Stripe subscription — free users without
      // a customer ID shouldn't reach here, but handle gracefully if they do.
      if (!customerId) {
        return NextResponse.json(
          { error: 'No billing account found. Please start a subscription first.' },
          { status: 400 }
        )
      }
      url = await createPortalSession(customerId, `${appUrl}/dashboard/billing`)
    } else {
      return NextResponse.json({ error: 'Invalid action or missing priceId for checkout' }, { status: 400 })
    }

    return NextResponse.json({ url })
  } catch (error) {
    console.error('POST /api/billing/session error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
