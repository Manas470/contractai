import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate, formatRelativeDate, getRiskBadgeColor, cn } from '@/lib/utils'
import { FileText, Plus, TrendingUp, Shield, AlertTriangle, CheckCircle2 } from 'lucide-react'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: membership } = await supabase
    .from('org_members')
    .select('org_id, organizations(name, plan, review_count, review_limit)')
    .eq('user_id', user!.id)
    .single()

  const org = (membership as any)?.organizations

  // Recent contracts
  const { data: contracts } = await supabase
    .from('contracts')
    .select('*, analysis:contract_analyses(risk_score, risk_level)')
    .eq('org_id', membership!.org_id)
    .order('created_at', { ascending: false })
    .limit(5)

  // Stats
  const { count: totalContracts } = await supabase
    .from('contracts')
    .select('*', { count: 'exact', head: true })
    .eq('org_id', membership!.org_id)

  const contractIds = (contracts ?? []).map(c => c.id)
  const { data: riskStats } = contractIds.length
    ? await supabase
        .from('contract_analyses')
        .select('risk_level')
        .in('contract_id', contractIds)
    : { data: [] }

  const highRisk = riskStats?.filter(r => r.risk_level === 'high' || r.risk_level === 'critical').length ?? 0

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back{user?.user_metadata?.full_name ? `, ${user.user_metadata.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-gray-500 mt-1">{org?.name ?? 'Your workspace'} · {org?.plan ?? 'Free'} plan</p>
        </div>
        <Link
          href="/dashboard/contracts/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New review
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Contracts', value: totalContracts ?? 0, icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'Reviews Used', value: `${org?.review_count ?? 0}/${org?.review_limit ?? 3}`, icon: TrendingUp, color: 'text-blue-600 bg-blue-50' },
          { label: 'High Risk', value: highRisk, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
          { label: 'Completed', value: (contracts ?? []).filter(c => c.status === 'completed').length, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-white p-5">
            <div className={cn('inline-flex h-10 w-10 items-center justify-center rounded-lg mb-3', stat.color)}>
              <stat.icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recent Contracts */}
      <div className="rounded-xl border bg-white">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-900">Recent contracts</h2>
          <Link href="/dashboard/contracts" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>

        {!contracts?.length ? (
          <div className="text-center py-16">
            <FileText className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No contracts yet</p>
            <p className="text-sm text-gray-400 mt-1">Upload your first contract to get started</p>
            <Link href="/dashboard/contracts/new" className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> Upload contract
            </Link>
          </div>
        ) : (
          <div className="divide-y">
            {contracts.map((contract) => {
              const analysis = (contract as any).analysis
              return (
                <Link
                  key={contract.id}
                  href={`/dashboard/contracts/${contract.id}`}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="h-9 w-9 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                    <FileText className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{contract.name}</p>
                    <p className="text-xs text-gray-400">{formatRelativeDate(contract.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {analysis && (
                      <>
                        <span className={cn('text-xs font-medium px-2 py-1 rounded-full', getRiskBadgeColor(analysis.risk_level))}>
                          {analysis.risk_level}
                        </span>
                        <span className="text-sm font-bold text-gray-700">{analysis.risk_score}</span>
                      </>
                    )}
                    {contract.status === 'analyzing' && (
                      <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">Analyzing…</span>
                    )}
                    {contract.status === 'pending' && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">Pending</span>
                    )}
                    {contract.status === 'failed' && (
                      <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">Failed</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
