import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/**
 * .env 에 Supabase 주소/키가 있으면 Supabase 백엔드를,
 * 없으면 null 이 되어 localStorage 데모 백엔드로 자동 전환됩니다.
 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey, { auth: { persistSession: false } }) : null

export const isSupabaseEnabled = supabase !== null

export const ATTACHMENT_BUCKET = 'attachments'
