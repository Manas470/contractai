import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Params = { params: { id: string } }

// GET /api/contracts/[id] — fetch a single contract with its analysis
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: contract, error } = await supabase
      .from('contracts')
      .select(`
        *,
        analysis:contract_analyses(*)
      `)
      .eq('id', params.id)
      .single()

    if (error || !contract) return NextResponse.json({ error: 'Contract not found' }, { status: 404 })

    // Generate signed URL for PDF viewing
    let signedUrl: string | null = null
    if (contract.storage_path) {
      const { data } = await supabase.storage
        .from('contracts')
        .createSignedUrl(contract.storage_path, 3600) // 1 hour TTL
      signedUrl = data?.signedUrl ?? null
    }

    return NextResponse.json({ contract: { ...contract, signed_url: signedUrl } })
  } catch (error) {
    console.error('GET /api/contracts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/contracts/[id]
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Fetch first to get storage path (RLS ensures ownership)
    const { data: contract } = await supabase
      .from('contracts')
      .select('storage_path')
      .eq('id', params.id)
      .single()

    if (!contract) return NextResponse.json({ error: 'Contract not found' }, { status: 404 })

    // Delete from storage
    await supabase.storage.from('contracts').remove([contract.storage_path])

    // Delete from DB (cascades to analysis)
    const { error } = await supabase.from('contracts').delete().eq('id', params.id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/contracts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
