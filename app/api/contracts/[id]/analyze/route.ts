import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { analyzeContract } from '@/lib/openai/analyze'

type Params = { params: { id: string } }

// POST /api/contracts/[id]/analyze — trigger AI analysis
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const supabase = createClient()
    const admin = createAdminClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Fetch the contract (RLS-protected)
    const { data: contract, error: contractError } = await supabase
      .from('contracts')
      .select('*')
      .eq('id', params.id)
      .single()

    if (contractError || !contract) {
      return NextResponse.json({ error: 'Contract not found' }, { status: 404 })
    }

    // Prevent re-analysis if already analyzing
    if (contract.status === 'analyzing') {
      return NextResponse.json({ error: 'Analysis already in progress' }, { status: 409 })
    }

    // Check we have text to analyze
    if (!contract.extracted_text || contract.extracted_text.trim().length < 100) {
      return NextResponse.json(
        { error: 'Contract text could not be extracted. Please ensure the PDF is text-based, not scanned.' },
        { status: 422 }
      )
    }

    // Mark as analyzing (use admin to bypass potential RLS on status updates)
    await admin
      .from('contracts')
      .update({ status: 'analyzing' })
      .eq('id', params.id)

    try {
      // Run AI analysis
      const { analysis, usage } = await analyzeContract(contract.extracted_text)

      // Upsert analysis record
      const { data: savedAnalysis, error: analysisError } = await admin
        .from('contract_analyses')
        .upsert({
          contract_id: params.id,
          ...analysis,
          model: 'gpt-4o',
          prompt_tokens: usage.prompt_tokens,
          completion_tokens: usage.completion_tokens,
          analyzed_at: new Date().toISOString(),
        }, { onConflict: 'contract_id' })
        .select()
        .single()

      if (analysisError) throw analysisError

      // Mark contract as completed
      await admin
        .from('contracts')
        .update({ status: 'completed' })
        .eq('id', params.id)

      return NextResponse.json({ analysis: savedAnalysis })
    } catch (aiError) {
      // Mark as failed
      await admin
        .from('contracts')
        .update({
          status: 'failed',
          error_message: aiError instanceof Error ? aiError.message : 'Analysis failed',
        })
        .eq('id', params.id)

      throw aiError
    }
  } catch (error) {
    console.error('POST /api/contracts/[id]/analyze error:', error)
    return NextResponse.json({ error: 'Analysis failed. Please try again.' }, { status: 500 })
  }
}
