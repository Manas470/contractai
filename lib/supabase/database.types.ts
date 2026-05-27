// Auto-generated types from Supabase schema
// Run: supabase gen types typescript --project-id <id> > lib/supabase/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          name: string
          slug: string
          plan: string
          review_count: number
          review_limit: number
          stripe_customer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          plan?: string
          review_count?: number
          review_limit?: number
          stripe_customer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['organizations']['Insert']>
      }
      org_members: {
        Row: {
          id: string
          org_id: string
          user_id: string
          role: string
          invited_at: string | null
          joined_at: string
        }
        Insert: {
          id?: string
          org_id: string
          user_id: string
          role?: string
          invited_at?: string | null
          joined_at?: string
        }
        Update: Partial<Database['public']['Tables']['org_members']['Insert']>
      }
      contracts: {
        Row: {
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
          status: string
          error_message: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          org_id: string
          uploaded_by: string
          name: string
          original_name: string
          storage_path: string
          file_size?: number
          mime_type?: string
          page_count?: number | null
          extracted_text?: string | null
          status?: string
          error_message?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['contracts']['Insert']>
      }
      contract_analyses: {
        Row: {
          id: string
          contract_id: string
          risk_score: number
          risk_level: string
          summary: string | null
          key_dates: Json
          parties: Json
          clauses: Json
          missing_clauses: Json
          redlines: Json
          model: string
          prompt_tokens: number
          completion_tokens: number
          analyzed_at: string
        }
        Insert: {
          id?: string
          contract_id: string
          risk_score?: number
          risk_level?: string
          summary?: string | null
          key_dates?: Json
          parties?: Json
          clauses?: Json
          missing_clauses?: Json
          redlines?: Json
          model?: string
          prompt_tokens?: number
          completion_tokens?: number
          analyzed_at?: string
        }
        Update: Partial<Database['public']['Tables']['contract_analyses']['Insert']>
      }
      subscriptions: {
        Row: {
          id: string
          org_id: string
          stripe_subscription_id: string | null
          stripe_price_id: string | null
          plan: string
          status: string
          current_period_start: string | null
          current_period_end: string | null
          cancel_at: string | null
          canceled_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          org_id: string
          stripe_subscription_id?: string | null
          stripe_price_id?: string | null
          plan?: string
          status?: string
          current_period_start?: string | null
          current_period_end?: string | null
          cancel_at?: string | null
          canceled_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['subscriptions']['Insert']>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
