import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Resource = {
  id: string
  title: string
  url: string
  tag: string
  submitted_by: string
  created_at: string
}

export const TAG_COLORS: Record<string, string> = {
  design:  'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  product: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  tech:    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  career:  'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  general: 'bg-zinc-600/40 text-zinc-300 border border-zinc-500/30',
}
