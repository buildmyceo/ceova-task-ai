import supabase from './supabaseClient.js';

async function check() {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('connect_code', 'CF7NDU')
        .single();
    
    if (error) {
        console.log('Error or no user found:', error.message);
    } else {
        console.log('User found with code CF7NDU:', data.email || data.name);
    }
}

check();
