import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Diagnostic logging
console.log("[Supabase] Configured URL:", supabaseUrl ? `${supabaseUrl.substring(0, 15)}...` : "MISSING");

let supabase;

try {
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("placeholder")) {
    throw new Error("Missing or invalid Supabase credentials");
  }
  supabase = createClient(supabaseUrl, supabaseAnonKey);
} catch (err) {
  console.warn("[Supabase] Initialization failed. Using safe-fail dummy client.", err.message);
  
  // Create a minimal dummy client to prevent downstream crashes
  supabase = {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      getSession: async () => ({ data: { session: null }, error: null }),
      signInWithOAuth: async () => ({ error: new Error("Supabase not configured") }),
      signOut: async () => ({ error: null }),
    }
  };
}

export { supabase };
