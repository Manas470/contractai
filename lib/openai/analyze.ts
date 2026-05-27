import OpenAI from 'openai'
import type { ContractAnalysis, ClauseAnalysis, RiskLevel } from '@/types'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const SYSTEM_PROMPT = `You are ContractAI, a world-class contract analysis AI trained on millions of commercial agreements. You extract, classify, and risk-score contract clauses with surgical precision.

Your analysis must be structured, actionable, and legally grounded. You identify:
- High-risk clauses that expose the client to significant liability
- Missing standard protections that should be present
- Specific redline suggestions to mitigate risks
- Key dates and obligations

Always respond with valid JSON matching the exact schema provided. Be thorough but concise.`

const buildAnalysisPrompt = (contractText: string) => `
Analyze this contract and return a structured JSON analysis. Be comprehensive.

CONTRACT TEXT:
---
${contractText.slice(0, 80000)} ${contractText.length > 80000 ? '\n[... contract truncated for length ...]' : ''}
---

Return ONLY valid JSON with this exact structure (no markdown, no explanation):
{
  "risk_score": <integer 0-100, where 100 = critical risk>,
  "risk_level": <"low"|"medium"|"high"|"critical">,
  "summary": <2-3 sentence executive summary of the contract and its key risks>,
  "parties": [
    { "name": <string>, "role": <string e.g. "Service Provider", "Client"> }
  ],
  "key_dates": [
    { "label": <string>, "date": <ISO date or description>, "description": <string> }
  ],
  "clauses": [
    {
      "id": <string slug e.g. "liability-cap">,
      "title": <clause name>,
      "text": <exact clause text, max 500 chars>,
      "risk": <"low"|"medium"|"high"|"critical">,
      "category": <"liability"|"indemnification"|"termination"|"payment"|"intellectual_property"|"confidentiality"|"dispute_resolution"|"governing_law"|"force_majeure"|"warranty"|"data_privacy"|"non_compete"|"other">,
      "suggestion": <null or actionable fix recommendation>
    }
  ],
  "missing_clauses": [
    {
      "title": <standard clause name>,
      "importance": <"required"|"recommended"|"optional">,
      "description": <why this matters and what it should cover>
    }
  ],
  "redlines": [
    {
      "clause_id": <matches a clause id above>,
      "original": <problematic original text, max 300 chars>,
      "suggested": <your improved version>,
      "reason": <one-sentence explanation>
    }
  ]
}

Risk scoring guidance:
- 0-25: Low risk — standard terms, balanced agreement
- 26-50: Medium risk — some one-sided terms, negotiate key points
- 51-75: High risk — significant exposure, require redlines before signing
- 76-100: Critical risk — do not sign without legal review and major changes
`

export interface AnalysisResult {
  analysis: Omit<ContractAnalysis, 'id' | 'contract_id' | 'model' | 'prompt_tokens' | 'completion_tokens' | 'analyzed_at'>
  usage: { prompt_tokens: number; completion_tokens: number }
}

export async function analyzeContract(contractText: string): Promise<AnalysisResult> {
  if (!contractText || contractText.trim().length < 100) {
    throw new Error('Contract text is too short to analyze. Minimum 100 characters required.')
  }

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildAnalysisPrompt(contractText) },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1, // Low temp for consistent, deterministic output
    max_tokens: 8000,
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('OpenAI returned empty response')

  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new Error('OpenAI returned invalid JSON')
  }

  // Validate and normalize the response
  const riskScore = Math.min(100, Math.max(0, Number(parsed.risk_score) || 0))
  const riskLevel = getRiskLevel(riskScore)

  return {
    analysis: {
      risk_score: riskScore,
      risk_level: riskLevel,
      summary: String(parsed.summary || ''),
      parties: Array.isArray(parsed.parties) ? parsed.parties : [],
      key_dates: Array.isArray(parsed.key_dates) ? parsed.key_dates : [],
      clauses: Array.isArray(parsed.clauses) ? parsed.clauses : [],
      missing_clauses: Array.isArray(parsed.missing_clauses) ? parsed.missing_clauses : [],
      redlines: Array.isArray(parsed.redlines) ? parsed.redlines : [],
    },
    usage: {
      prompt_tokens: response.usage?.prompt_tokens ?? 0,
      completion_tokens: response.usage?.completion_tokens ?? 0,
    },
  }
}

function getRiskLevel(score: number): RiskLevel {
  if (score <= 25) return 'low'
  if (score <= 50) return 'medium'
  if (score <= 75) return 'high'
  return 'critical'
}

/** Extract text from a PDF buffer using pdf-parse */
export async function extractTextFromPDF(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  // Dynamic import to avoid edge runtime issues
  const pdfParse = (await import('pdf-parse')).default
  const data = await pdfParse(buffer)
  return {
    text: data.text,
    pageCount: data.numpages,
  }
}
