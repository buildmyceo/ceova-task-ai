import supabase from './supabaseClient.js';

const user_id = 'b9743061-bd34-41aa-949c-08d64728ba0a';
const code = 'JYUW4L'; // Reusing the same code for simplicity

async function run() {
    console.log(`Ensuring user exists and updating code: ${user_id}`);
    
    // Using upsert to ensure the user exists
    const { error } = await supabase
        .from('users')
        .upsert({ 
            id: user_id, 
            connect_code: code,
            name: 'Test User' 
        });

    if (error) {
        console.error('Error:', error);
        process.exit(1);
    }

    console.log(`SUCCESS: User updated/created with Code -> ${code}`);
    process.exit(0);
}

run();
