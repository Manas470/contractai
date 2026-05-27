import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate, getRiskBadgeColor, getRiskColor, getRiskScoreColor, cn } from '@/lib/utils'
import {
  ArrowLeft, AlertTriangle, Calendar, Users, Lightbulb, Download,
} from 'lucide-react'
import type { ContractAnalysis, ClauseAnalysis, RiskLevel } from '@/types'
import { ReAnalyzeButton } from '@/components/contracts/ReAnalyzeButton'

type Props = { params: { id: string } }

export default async function ContractAnalysisPage({ params }: Props) {
  const supabase = createClient()

  const { data: contract } = await supabase
    .from('contracts')
    .select('*, analysis:contract_analyses(*)')
    .eq('id', params.id)
    .single()

  if (!contract) notFound()

  const analysis = (contract as any).analysis as ContractAnalysis | null

  // Get signed URL for PDF download
  let signedUrl: string | null = null
  if (contract.storage_path) {
    const { data } = await supabase.storage
      .from('contracts')
      .createSignedUrl(contract.storage_path, 3600)
    signedUrl = data?.signedUrl ?? null
  }

  const riskColor = analysis ? getRiskScoreColor(analysis.risk_score) : '#6b7280'

  return (
    <div className="p-8">
      {/* Back + Header */}
      <div className="mb-6">
        <Link href="/dashboard/contracts" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="h-4 w-4" /> All contracts
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{contract.name}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Uploaded {formatDate(contract.created_at)}
              {contract.page_count && ` · ${contract.page_count} pages`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {signedUrl && (
              <a
                href={signedUrl}
                download={contract.original_name}
                className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm text-gray-600 hover:bg-gray-50"
              >
                <Download className="h-4 w-4" /> Download
              </a>
            )}
            {(contract.status === 'pending' || contract.status === 'failed') && (
              <ReAnalyzeButton contractId={contract.id} />
            )}
          </div>
        </div>
      </div>

      {/* Status: not analyzed */}
      {contract.status === 'pending' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
          <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
          <p className="font-medium text-amber-900">Analysis not started</p>
          <p className="text-sm text-amber-700 mt-1">Click "Analyze" to get your AI risk report.</p>
        </div>
      )}

      {contract.status === 'analyzing' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-6 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mx-auto mb-2" />
          <p className="font-medium text-indigo-900">Analyzing your contract…</p>
          <p className="text-sm text-indigo-700 mt-1">This usually takes 15–30 seconds. Refresh to see results.</p>
        </div>
      )}

      {contract.status === 'failed' && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <p className="font-medium text-red-900">Analysis failed</p>
          <p className="text-sm text-red-700 mt-1">{contract.error_message ?? 'Please try re-analyzing.'}</p>
        </div>
      )}

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-6 animate-fade-in">
          {/* Risk Score Hero */}
          <div className="rounded-xl border bg-white p-6">
            <div className="flex items-center gap-6">
              {/* Score gauge */}
              <div className="relative h-24 w-24 flex-shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke={riskColor}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${(analysis.risk_score / 100) * 251} 251`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center rotate-0">
                  <span className="text-2xl font-bold" style={{ color: riskColor }}>{analysis.risk_score}</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn('text-sm font-semibold uppercase tracking-wide px-3 py-1 rounded-full', getRiskBadgeColor(analysis.risk_level as RiskLevel))}>
                    {analysis.risk_level} Risk
                  </span>
                  <span className="text-xs text-gray-400">Risk Score: {analysis.risk_score}/100</span>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed">{analysis.summary}</p>
              </div>
            </div>

            {/* Quick stats */}
            <div className="mt-4 grid grid-cols-4 gap-4 pt-4 border-t">
              {[
                { label: 'Clauses found', value: analysis.clauses?.length ?? 0 },
                { label: 'High risk', value: analysis.clauses?.filter(c => c.risk === 'high' || c.risk === 'critical').length ?? 0 },
                { label: 'Missing clauses', value: analysis.missing_clauses?.length ?? 0 },
                { label: 'Redlines', value: analysis.redlines?.length ?? 0 },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <p className="text-xl font-bold text-gray-900">{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Clauses — main column */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-semibold text-gray-900">Clause Analysis</h2>
              {(analysis.clauses ?? []).map((clause: ClauseAnalysis) => (
                <div key={clause.id} className={cn('rounded-xl border p-4', getRiskColor(clause.risk as RiskLevel))}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <h3 className="font-medium text-sm">{clause.title}</h3>
                      <span className="text-xs opacity-70 capitalize">{clause.category.replaceAll('_', ' ')}</span>
                    </div>
                    <span className={cn('flex-shrink-0 text-xs font-semibold uppercase px-2 py-0.5 rounded-full', getRiskBadgeColor(clause.risk as RiskLevel))}>
                      {clause.risk}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-80 mb-2">{clause.text}</p>
                  {clause.suggestion && (
                    <div className="flex items-start gap-2 mt-2 pt-2 border-t border-current border-opacity-20">
                      <Lightbulb className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 opacity-70" />
                      <p className="text-xs opacity-80">{clause.suggestion}</p>
                    </div>
                  )}
                </div>
              ))}

              {/* Redlines */}
              {analysis.redlines?.length > 0 && (
                <div>
                  <h2 className="font-semibold text-gray-900 mt-6 mb-3">AI Redlines</h2>
                  {analysis.redlines.map((r, i) => (
                    <div key={i} className="rounded-xl border bg-white p-4 mb-3">
                      <p className="text-xs font-medium text-gray-700 mb-2">Clause: {r.clause_id}</p>
                      <div className="space-y-2">
                        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2">
                          <p className="text-xs font-medium text-red-700 mb-1">Original</p>
                          <p className="text-xs text-red-800 font-mono">{r.original}</p>
                        </div>
                        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2">
                          <p className="text-xs font-medium text-green-700 mb-1">Suggested</p>
                          <p className="text-xs text-green-800 font-mono">{r.suggested}</p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2 italic">{r.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Parties */}
              {analysis.parties?.length > 0 && (
                <div className="rounded-xl border bg-white p-4">
                  <h3 className="font-semibold text-sm text-gray-900 mb-3 flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-400" /> Parties
                  </h3>
                  <div className="space-y-2">
                    {analysis.parties.map((p, i) => (
                      <div key={i} className="text-sm">
                        <p className="font-medium text-gray-800">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.role}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Dates */}
              {analysis.key_dates?.length > 0 && (
                <div className="rounded-xl border bg-white p-4">
                  <h3 className="font-semibold text-sm text-gray-900 mb-3 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" /> Key Dates
                  </h3>
                  <div className="space-y-2">
                    {analysis.key_dates.map((d, i) => (
                      <div key={i} className="text-sm">
                        <p className="font-medium text-gray-800">{d.label}</p>
                        <p className="text-xs text-indigo-600">{d.date}</p>
                        <p className="text-xs text-gray-500">{d.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing Clauses */}
              {analysis.missing_clauses?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <h3 className="font-semibold text-sm text-amber-900 mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" /> Missing Clauses
                  </h3>
                  <div className="space-y-3">
                    {analysis.missing_clauses.map((m, i) => (
                      <div key={i}>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-medium text-amber-900">{m.title}</p>
                          <span className={cn('text-xs px-1.5 py-0.5 rounded', m.importance === 'required' ? 'bg-red-100 text-red-700' : m.importance === 'recommended' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600')}>
                            {m.importance}
                          </span>
                        </div>
                        <p className="text-xs text-amber-700 mt-0.5">{m.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Meta */}
              <div className="rounded-xl border bg-white p-4 text-xs text-gray-400 space-y-1">
                <p>Model: {analysis.model}</p>
                <p>Tokens: {(analysis.prompt_tokens + analysis.completion_tokens).toLocaleString()}</p>
                <p>Analyzed: {formatDate(analysis.analyzed_at)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

