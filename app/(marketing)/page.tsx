import Link from 'next/link'
import { ArrowRight, Shield, Zap, FileSearch, TrendingUp, CheckCircle2, Star } from 'lucide-react'
import { PRICING_PLANS } from '@/types'
import { cn } from '@/lib/utils'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Shield className="h-6 w-6 text-indigo-600" />
            ContractAI
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <Link href="#features" className="text-gray-600 hover:text-gray-900 transition-colors">Features</Link>
            <Link href="#pricing" className="text-gray-600 hover:text-gray-900 transition-colors">Pricing</Link>
            <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors">Log in</Link>
            <Link href="/signup" className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 transition-colors">
              Get started free
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="py-20 md:py-32 bg-gradient-to-b from-indigo-50/50 to-white">
          <div className="container text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-sm text-indigo-700 mb-6">
              <Zap className="h-3.5 w-3.5" />
              Powered by GPT-4o
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-gray-900 mb-6">
              Review contracts in
              <span className="text-indigo-600"> minutes, </span>
              not days
            </h1>
            <p className="max-w-2xl mx-auto text-xl text-gray-600 mb-10">
              Upload any contract. Get instant risk scoring, clause extraction, missing clause alerts,
              and AI-powered redline suggestions. Built for legal teams, ops, and founders.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-indigo-600 px-8 text-base font-medium text-white hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
              >
                Start for free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#pricing"
                className="inline-flex h-12 items-center rounded-lg border border-gray-200 px-8 text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                See pricing
              </Link>
            </div>
            <p className="mt-4 text-sm text-gray-500">No credit card required · 3 free reviews/month</p>

            {/* Hero demo card */}
            <div className="mt-16 max-w-3xl mx-auto rounded-2xl border shadow-2xl shadow-indigo-100 overflow-hidden">
              <div className="bg-gray-900 px-4 py-3 flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-400"/>
                <div className="h-3 w-3 rounded-full bg-yellow-400"/>
                <div className="h-3 w-3 rounded-full bg-green-400"/>
                <span className="ml-2 text-xs text-gray-400">ContractAI Analysis</span>
              </div>
              <div className="bg-white p-6 text-left">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">NDA — Acme Corp v2.pdf</p>
                    <p className="text-xs text-gray-400">Analyzed in 12 seconds</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold text-amber-500">67</span>
                    <div>
                      <p className="text-xs font-medium text-amber-600">HIGH RISK</p>
                      <p className="text-xs text-gray-400">Risk Score</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Unlimited liability clause detected', risk: 'high' },
                    { label: 'No dispute resolution mechanism', risk: 'medium' },
                    { label: 'Missing data protection clause', risk: 'medium' },
                    { label: 'Governing law clause present', risk: 'low' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                      <span className={cn(
                        'h-2 w-2 rounded-full flex-shrink-0',
                        item.risk === 'high' ? 'bg-red-500' : item.risk === 'medium' ? 'bg-amber-400' : 'bg-green-500'
                      )}/>
                      <p className="text-sm text-gray-700">{item.label}</p>
                      <span className={cn(
                        'ml-auto text-xs font-medium px-2 py-0.5 rounded-full',
                        item.risk === 'high' ? 'bg-red-100 text-red-700' : item.risk === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                      )}>{item.risk}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 md:py-28">
          <div className="container">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Everything you need to review smarter</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">From first upload to final signature, ContractAI cuts review time by 90%.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  icon: Zap,
                  title: 'Instant Risk Scoring',
                  desc: 'Every contract gets a 0–100 risk score backed by GPT-4o analysis. Know in seconds whether a contract is safe to sign.',
                  color: 'text-indigo-600 bg-indigo-50',
                },
                {
                  icon: FileSearch,
                  title: 'Deep Clause Extraction',
                  desc: 'AI identifies and categorizes every clause — liability, indemnification, IP, termination, confidentiality, and 10+ more.',
                  color: 'text-violet-600 bg-violet-50',
                },
                {
                  icon: Shield,
                  title: 'Missing Clause Alerts',
                  desc: 'Get alerted when standard protections are absent — limitation of liability, data protection, force majeure, and more.',
                  color: 'text-blue-600 bg-blue-50',
                },
                {
                  icon: TrendingUp,
                  title: 'Redline Suggestions',
                  desc: 'AI generates plain-English redlines with specific replacement language for every high-risk clause.',
                  color: 'text-emerald-600 bg-emerald-50',
                },
                {
                  icon: CheckCircle2,
                  title: 'Key Date Extraction',
                  desc: 'Never miss a deadline. ContractAI surfaces every important date — renewal, termination, payment, and notice periods.',
                  color: 'text-orange-600 bg-orange-50',
                },
                {
                  icon: Star,
                  title: 'Team Collaboration',
                  desc: 'Share analysis results with your team, add comments, and track review history. Built-in workspace management.',
                  color: 'text-pink-600 bg-pink-50',
                },
              ].map((feature) => (
                <div key={feature.title} className="rounded-xl border p-6 hover:shadow-md transition-shadow">
                  <div className={cn('inline-flex h-10 w-10 items-center justify-center rounded-lg mb-4', feature.color)}>
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-20 md:py-28 bg-gray-50">
          <div className="container">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Simple, transparent pricing</h2>
              <p className="text-lg text-gray-600">Start free. Scale as your team grows. No hidden fees.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {PRICING_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={cn(
                    'rounded-2xl border bg-white p-6 flex flex-col',
                    plan.highlighted && 'border-indigo-600 shadow-lg shadow-indigo-100 relative'
                  )}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-medium text-white">Most popular</span>
                    </div>
                  )}
                  <div className="mb-4">
                    <h3 className="font-semibold text-gray-900">{plan.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                  </div>
                  <div className="mb-6">
                    {plan.price !== null ? (
                      <div className="flex items-end gap-1">
                        <span className="text-4xl font-bold text-gray-900">${plan.price}</span>
                        <span className="text-gray-500 mb-1">/mo</span>
                      </div>
                    ) : (
                      <span className="text-2xl font-bold text-gray-900">Custom</span>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {typeof plan.reviewLimit === 'number' ? `${plan.reviewLimit} reviews/month` : 'Unlimited reviews'}
                    </p>
                  </div>
                  <ul className="space-y-2 mb-8 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.id === 'enterprise' ? 'mailto:hello@contractai.io' : '/signup'}
                    className={cn(
                      'w-full inline-flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors',
                      plan.highlighted
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                    )}
                  >
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-indigo-600" />
            <span className="font-medium text-gray-900">ContractAI</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-gray-900 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-gray-900 transition-colors">Terms</Link>
            <Link href="mailto:hello@contractai.io" className="hover:text-gray-900 transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
