// ============================================================
// ContractAI — Shared TypeScript Types
// ============================================================

export type PlanId = 'free' | 'starter' | 'pro' | 'enterprise'
export type ContractStatus = 'uploading' | 'pending' | 'analyzing' | 'completed' | 'failed'
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
export type OrgRole = 'owner' | 'admin' | 'member'

// ─── Database Row Types ───────────────────────────────────────

export interface Organization {
  id: string
  name: string
  slug: string
  plan: PlanId
  review_count: number
  review_limit: number
  stripe_customer_id: string | null
  created_at: string
  updated_at: string
}

export interface OrgMember {
  id: string
  org_id: string
  user_id: string
  role: OrgRole
  invited_at: string | null
  joined_at: string
}

export interface Contract {
  id: string
  org_id: string
  uploaded_by: string
  name: string
  original_name: string
  storage_path: string
  file_size: number
  mime_type: string
  page_count: number | null
  extracted_text: string | null
  status: ContractStatus
  error_message: string | null
  created_at: string
  updated_at: string
  // joined
  analysis?: ContractAnalysis
}

export interface ClauseAnalysis {
  id: string
  title: string
  text: string
  risk: RiskLevel
  category: ClauseCategory
  suggestion: string | null
  page_reference?: string
}

export interface KeyDate {
  label: string
  date: string
  description: string
}

export interface Party {
  name: string
  role: string
}

export interface MissingClause {
  title: string
  importance: 'required' | 'recommended' | 'optional'
  description: string
}

export interface Redline {
  clause_id: string
  original: string
  suggested: string
  reason: string
}

export interface ContractAnalysis {
  id: string
  contract_id: string
  risk_score: number
  risk_level: RiskLevel
  summary: string | null
  key_dates: KeyDate[]
  parties: Party[]
  clauses: ClauseAnalysis[]
  missing_clauses: MissingClause[]
  redlines: Redline[]
  model: string
  prompt_tokens: number
  completion_tokens: number
  analyzed_at: string
}

export interface Subscription {
  id: string
  org_id: string
  stripe_subscription_id: string | null
  stripe_price_id: string | null
  plan: PlanId
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'unpaid'
  current_period_start: string | null
  current_period_end: string | null
  cancel_at: string | null
  canceled_at: string | null
  created_at: string
  updated_at: string
}

// ─── Clause Categories ───────────────────────────────────────

export type ClauseCategory =
  | 'liability'
  | 'indemnification'
  | 'termination'
  | 'payment'
  | 'intellectual_property'
  | 'confidentiality'
  | 'dispute_resolution'
  | 'governing_law'
  | 'force_majeure'
  | 'warranty'
  | 'data_privacy'
  | 'non_compete'
  | 'other'

// ─── API Request/Response Types ──────────────────────────────

export interface UploadContractResponse {
  contract: Contract
}

export interface AnalyzeContractResponse {
  analysis: ContractAnalysis
}

export interface CreateBillingSessionResponse {
  url: string
}

// ─── UI State Types ───────────────────────────────────────────

export interface UploadState {
  file: File | null
  progress: number
  status: 'idle' | 'uploading' | 'processing' | 'done' | 'error'
  error: string | null
  contractId: string | null
}

// ─── Pricing Plans ────────────────────────────────────────────

export interface PricingPlan {
  id: PlanId
  name: string
  price: number | null
  interval: 'month' | 'year' | null
  description: string
  reviewLimit: number | string
  features: string[]
  cta: string
  highlighted?: boolean
  stripePriceId?: string
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    interval: 'month',
    description: 'For individuals exploring AI contract review',
    reviewLimit: 3,
    features: [
      '3 contract reviews/month',
      'Risk scoring',
      'Clause extraction',
      'PDF export',
      '1 workspace',
    ],
    cta: 'Get started free',
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 49,
    interval: 'month',
    description: 'For small teams and freelancers',
    reviewLimit: 50,
    highlighted: true,
    features: [
      '50 contract reviews/month',
      'Everything in Free',
      'Redline suggestions',
      'Missing clause detection',
      'Up to 5 team members',
      'Email support',
    ],
    cta: 'Start free trial',
    // stripePriceId is injected server-side via /api/billing/plans — never put server env vars here
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 149,
    interval: 'month',
    description: 'For growing legal and ops teams',
    reviewLimit: 500,
    features: [
      '500 contract reviews/month',
      'Everything in Starter',
      'Advanced risk analytics',
      'Contract comparison',
      'Unlimited team members',
      'Priority support + SLA',
      'API access',
    ],
    cta: 'Start free trial',
    stripePriceId: process.env.STRIPE_PRICE_PRO,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: null,
    interval: null,
    description: 'For large legal departments and law firms',
    reviewLimit: 'Unlimited',
    features: [
      'Unlimited reviews',
      'Everything in Pro',
      'Custom AI model fine-tuning',
      'SSO / SAML',
      'Audit logs',
      'Dedicated CSM',
      'Custom integrations',
    ],
    cta: 'Contact sales',
  },
]
