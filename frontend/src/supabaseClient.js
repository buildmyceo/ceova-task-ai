import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log("[Supabase Init] Checking environment variables...")
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Supabase Init Error] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
} else {
  console.log("[Supabase Init] URL detected:", supabaseUrl.substring(0, 15) + "...")
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

export default supabase
