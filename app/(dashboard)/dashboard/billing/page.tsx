'use client'

import { useState, useEffect } from 'react'
import { CheckCircle2, CreditCard, Loader2, Zap, Shield, AlertCircle } from 'lucide-react'
import { PRICING_PLANS } from '@/types'
import { cn } from '@/lib/utils'

interface PriceIds {
  starter: string | null
  pro: string | null
}

export default function BillingPage() {
  const [loading, setLoading] = useState<string | null>(null)
  const [priceIds, setPriceIds] = useState<PriceIds>({ starter: null, pro: null })
  const [priceError, setPriceError] = useState(false)

  // Fetch price IDs server-side via API (env vars aren't available on the client)
  useEffect(() => {
    fetch('/api/billing/plans')
      .then(r => r.json())
      .then((data: PriceIds) => setPriceIds(data))
      .catch(() => setPriceError(true))
  }, [])

  function getPriceId(planId: string): string | null {
    return priceIds[planId as keyof PriceIds] ?? null
  }

  async function handleAction(action: string, priceId?: string | null) {
    if (action === 'checkout' && !priceId) {
      alert('Pricing configuration is not set up yet. Contact support.')
      return
    }
    setLoading(action + (priceId ?? ''))
    try {
      const res = await fetch('/api/billing/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, priceId }),
      })
      const data = await res.json()
      if (!res.ok) {
        alert(data.error ?? 'Something went wrong. Please try again.')
        return
      }
      if (data.url) window.location.href = data.url
    } catch {
      alert('Something went wrong. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Billing & Plans</h1>
        <p className="text-gray-500 mt-1">Manage your subscription and usage.</p>
      </div>

      {priceError && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-800">Could not load pricing information. Please refresh or contact support.</p>
        </div>
      )}

      {/* Current plan summary */}
      <div className="rounded-xl border bg-white p-6 mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center">
            <Shield className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Current Plan</p>
            <p className="text-sm text-gray-500">Manage invoices and payment methods below</p>
          </div>
        </div>
        <button
          onClick={() => handleAction('portal')}
          disabled={!!loading}
          className="inline-flex h-9 items-center gap-2 rounded-lg border px-4 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading === 'portal' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
          Manage billing
        </button>
      </div>

      {/* Plans */}
      <h2 className="font-semibold text-gray-900 mb-4">Choose a plan</h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {PRICING_PLANS.map((plan) => {
          const priceId = getPriceId(plan.id)
          const isLoadingThis = loading === 'checkout' + (priceId ?? '')

          return (
            <div
              key={plan.id}
              className={cn(
                'rounded-2xl border bg-white p-5 flex flex-col',
                plan.highlighted && 'border-indigo-500 shadow-md shadow-indigo-100'
              )}
            >
              {plan.highlighted && (
                <span className="text-xs font-medium text-indigo-600 mb-2">⭐ Most popular</span>
              )}
              <h3 className="font-semibold text-gray-900 mb-1">{plan.name}</h3>
              {plan.price !== null ? (
                <div className="flex items-end gap-1 mb-4">
                  <span className="text-3xl font-bold text-gray-900">${plan.price}</span>
                  <span className="text-gray-400 text-sm mb-0.5">/mo</span>
                </div>
              ) : (
                <div className="text-2xl font-bold text-gray-900 mb-4">Custom</div>
              )}
              <ul className="space-y-1.5 mb-6 flex-1">
                {plan.features.slice(0, 4).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-gray-600">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {plan.id === 'enterprise' ? (
                <a
                  href="mailto:hello@contractai.io"
                  className="w-full h-9 rounded-lg border text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center"
                >
                  Contact sales
                </a>
              ) : plan.id === 'free' ? (
                <button
                  disabled
                  className="w-full h-9 rounded-lg border text-sm font-medium text-gray-400 cursor-not-allowed bg-gray-50"
                >
                  Free forever
                </button>
              ) : (
                <button
                  onClick={() => handleAction('checkout', priceId)}
                  disabled={!!loading || !priceId}
                  title={!priceId ? 'Stripe price ID not configured' : undefined}
                  className={cn(
                    'w-full h-9 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2',
                    plan.highlighted
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60'
                      : 'border text-gray-700 hover:bg-gray-50 disabled:opacity-60'
                  )}
                >
                  {isLoadingThis ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <><Zap className="h-3.5 w-3.5" /> Upgrade — 14-day trial</>
                  )}
                </button>
              )}
            </div>
          )
        })}
      </div>

      <p className="mt-6 text-xs text-gray-400 text-center">
        All paid plans include a 14-day free trial. Cancel anytime from your billing portal.
      </p>
    </div>
  )
}
