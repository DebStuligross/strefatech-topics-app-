import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type ArticleType =
  | 'friday_finds'
  | 'deep_dive'
  | 'how_to'
  | 'opinion_essay'
  | 'my_ai_confessions'
  | 'app_overview'

export type ArticleStatus = 'published' | 'scheduled' | 'future'

export type IdeaStatus = 'new' | 'considering' | 'shelved' | 'promoted'

export interface Series {
  id: string
  name: string
  description: string | null
  created_at: string
}

export interface App {
  id: string
  name: string
  category: string | null
  url: string | null
  created_at: string
}

export interface Article {
  id: string
  number: number
  title: string
  pub_date: string | null
  article_type: ArticleType
  status: ArticleStatus
  substack_url: string | null
  open_rate: number | null
  recipient_count: number | null
  views: number | null
  series_id: string | null
  series_order: number | null
  notes: string | null
  created_at: string
  updated_at: string
  // joined
  series?: Series | null
  apps?: App[]
}

export interface Idea {
  id: string
  title: string
  notes: string | null
  article_type: ArticleType | null
  status: IdeaStatus
  created_at: string
}

export const ARTICLE_TYPE_LABELS: Record<ArticleType, string> = {
  friday_finds: 'Friday Finds',
  deep_dive: 'Deep Dive',
  how_to: 'How-To',
  opinion_essay: 'Opinion / Essay',
  my_ai_confessions: 'My AI Confessions',
  app_overview: 'App Focus',
}

export const ARTICLE_TYPE_COLORS: Record<ArticleType, string> = {
  friday_finds: 'bg-blue-100 text-blue-800',
  deep_dive: 'bg-purple-100 text-purple-800',
  how_to: 'bg-green-100 text-green-800',
  opinion_essay: 'bg-amber-100 text-amber-800',
  my_ai_confessions: 'bg-rose-100 text-rose-800',
  app_overview: 'bg-teal-100 text-teal-800',
}

export const STATUS_COLORS: Record<ArticleStatus, string> = {
  published: 'bg-emerald-100 text-emerald-800',
  scheduled: 'bg-sky-100 text-sky-800',
  future: 'bg-gray-100 text-gray-600',
}
