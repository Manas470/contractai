import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractTextFromPDF } from '@/lib/openai/analyze'
import { validateContractFile } from '@/lib/utils'

// GET /api/contracts — list all contracts for the user's org
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single()

    if (!membership) return NextResponse.json({ error: 'No organization found' }, { status: 404 })

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') ?? '1')
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 100)
    const status = searchParams.get('status')
    const search = searchParams.get('q')

    let query = supabase
      .from('contracts')
      .select(`
        *,
        analysis:contract_analyses(risk_score, risk_level, summary, analyzed_at)
      `, { count: 'exact' })
      .eq('org_id', membership.org_id)
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1)

    if (status) query = query.eq('status', status)
    if (search) query = query.ilike('name', `%${search}%`)

    const { data: contracts, count, error } = await query

    if (error) throw error

    return NextResponse.json({
      contracts,
      pagination: { page, limit, total: count ?? 0, pages: Math.ceil((count ?? 0) / limit) },
    })
  } catch (error) {
    console.error('GET /api/contracts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/contracts — upload a new contract
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Parse multipart form
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const name = formData.get('name') as string | null

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    // Validate file
    const validationError = validateContractFile(file)
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 })

    // Get org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single()

    if (!membership) return NextResponse.json({ error: 'No organization found' }, { status: 404 })

    // Check review limit
    const { data: org } = await supabase
      .from('organizations')
      .select('review_count, review_limit, plan')
      .eq('id', membership.org_id)
      .single()

    if (org && org.review_count >= org.review_limit) {
      return NextResponse.json(
        { error: 'Review limit reached. Upgrade your plan to continue.', code: 'LIMIT_REACHED' },
        { status: 402 }
      )
    }

    // Generate unique storage path
    const timestamp = Date.now()
    const ext = file.name.split('.').pop() ?? 'pdf'
    const storagePath = `${membership.org_id}/${timestamp}-${crypto.randomUUID()}.${ext}`
    const contractName = name?.trim() || file.name.replace(/\.[^/.]+$/, '')

    // Upload to Supabase Storage
    const fileBuffer = await file.arrayBuffer()
    const { error: storageError } = await supabase.storage
      .from('contracts')
      .upload(storagePath, fileBuffer, {
        contentType: file.type,
        upsert: false,
      })

    if (storageError) throw storageError

    // Extract text from PDF
    let extractedText: string | null = null
    let pageCount: number | null = null

    if (file.type === 'application/pdf') {
      try {
        const result = await extractTextFromPDF(Buffer.from(fileBuffer))
        extractedText = result.text
        pageCount = result.pageCount
      } catch (err) {
        console.warn('PDF text extraction failed:', err)
        // Don't fail the upload — we can still store the file
      }
    }

    // Create contract record
    const { data: contract, error: dbError } = await supabase
      .from('contracts')
      .insert({
        org_id: membership.org_id,
        uploaded_by: user.id,
        name: contractName,
        original_name: file.name,
        storage_path: storagePath,
        file_size: file.size,
        mime_type: file.type,
        page_count: pageCount,
        extracted_text: extractedText,
        status: 'pending',
      })
      .select()
      .single()

    if (dbError) throw dbError

    return NextResponse.json({ contract }, { status: 201 })
  } catch (error) {
    console.error('POST /api/contracts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
