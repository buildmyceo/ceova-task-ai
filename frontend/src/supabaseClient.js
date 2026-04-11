import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log("[Supabase Init] URL detected:", supabaseUrl?.substring(0, 15) + "...")

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
