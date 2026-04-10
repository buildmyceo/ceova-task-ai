import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ghndakzkwgxuinqoqvlg.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdobmRha3prd2d4dWlucW9xdmxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2MjMzODgsImV4cCI6MjA5MTE5OTM4OH0.q1XpxFZLiPqmfJfDwAEEkAjh2Q0srocJoo7Q9Qj-q8o'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
