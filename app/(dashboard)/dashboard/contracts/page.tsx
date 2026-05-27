import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatRelativeDate, getRiskBadgeColor, formatBytes, cn } from '@/lib/utils'
import { Plus, FileText, Search } from 'lucide-react'
import type { RiskLevel } from '@/types'

export const metadata = { title: 'Contracts' }

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; page?: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: membership } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('user_id', user!.id)
    .single()

  const page = parseInt(searchParams.page ?? '1')
  const limit = 20
  const search = searchParams.q
  const statusFilter = searchParams.status

  let query = supabase
    .from('contracts')
    .select('*, analysis:contract_analyses(risk_score, risk_level)', { count: 'exact' })
    .eq('org_id', membership!.org_id)
    .order('created_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)

  if (search) query = query.ilike('name', `%${search}%`)
  if (statusFilter) query = query.eq('status', statusFilter)

  const { data: contracts, count } = await query
  const totalPages = Math.ceil((count ?? 0) / limit)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contracts</h1>
          <p className="text-gray-500 text-sm mt-0.5">{count ?? 0} total</p>
        </div>
        <Link
          href="/dashboard/contracts/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" /> New review
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <form className="relative flex-1 max-w-xs flex items-center gap-2">
          {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              name="q"
              defaultValue={search}
              placeholder="Search contracts…"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-3 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex-shrink-0"
          >
            Search
          </button>
        </form>
        <div className="flex gap-1">
          {['', 'pending', 'completed', 'failed'].map((s) => {
            const params = new URLSearchParams()
            if (s) params.set('status', s)
            if (search) params.set('q', search)
            const href = `?${params.toString()}`
            return (
              <Link
                key={s}
                href={href}
                className={cn(
                  'h-9 px-3 rounded-lg text-sm transition-colors',
                  statusFilter === s || (!statusFilter && !s)
                    ? 'bg-indigo-600 text-white'
                    : 'border text-gray-600 hover:bg-gray-50'
                )}
              >
                {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-white overflow-hidden">
        {!contracts?.length ? (
          <div className="text-center py-16">
            <FileText className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">
              {search ? `No contracts matching "${search}"` : 'No contracts yet'}
            </p>
            <Link href="/dashboard/contracts/new" className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> Upload contract
            </Link>
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 w-10">#</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Contract</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Risk</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Score</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Size</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Uploaded</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {contracts.map((contract, i) => {
                  const analysis = (contract as any).analysis
                  return (
                    <tr key={contract.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400">{(page - 1) * limit + i + 1}</td>
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/contracts/${contract.id}`} className="flex items-center gap-3 group">
                          <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                            <FileText className="h-4 w-4 text-indigo-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 group-hover:text-indigo-600 transition-colors">{contract.name}</p>
                            <p className="text-xs text-gray-400">{contract.original_name}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-xs px-2 py-1 rounded-full font-medium',
                          contract.status === 'completed' ? 'bg-green-100 text-green-700' :
                          contract.status === 'analyzing' ? 'bg-indigo-100 text-indigo-700 animate-pulse' :
                          contract.status === 'failed' ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-600'
                        )}>
                          {contract.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {analysis && (
                          <span className={cn('text-xs font-medium px-2 py-1 rounded-full', getRiskBadgeColor(analysis.risk_level as RiskLevel))}>
                            {analysis.risk_level}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-700">
                        {analysis ? analysis.risk_score : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{formatBytes(contract.file_size)}</td>
                      <td className="px-4 py-3 text-gray-500">{formatRelativeDate(contract.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
                <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
                <div className="flex gap-2">
                  {page > 1 && <Link href={`?page=${page - 1}${search ? `&q=${search}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`} className="h-8 px-3 rounded-lg border text-sm text-gray-600 hover:bg-white">Previous</Link>}
                  {page < totalPages && <Link href={`?page=${page + 1}${search ? `&q=${search}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`} className="h-8 px-3 rounded-lg border text-sm text-gray-600 hover:bg-white">Next</Link>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
