import cron from 'node-cron';
import supabase from '../shared/supabaseClient.js';
import bot from './bot.js';

/* SCHEDULER LOGIC - RUNS EVERY MINUTE */
cron.schedule('* * * * *', async () => {
    const now = new Date();
    const nowISO = now.toISOString();

    console.log(`[${nowISO}] Checking reminders...`);

    try {
        // 1. Fetch pending tasks that are due at or before the current time
        const { data: tasks, error: tasksError } = await supabase
            .from('tasks')
            .select('*')
            .eq('status', 'pending')
            .lte('reminder_time', nowISO);

        if (tasksError) {
            console.error('Error fetching tasks from Supabase:', tasksError.message);
            return;
        }

        if (!tasks || tasks.length === 0) {
            console.log('No pending reminders found.');
            return;
        }

        console.log(`Processing ${tasks.length} task(s)...`);

        for (let task of tasks) {
            console.log(`\n- Task ID: ${task.id} | Title: "${task.title}"`);
            console.log(`  Scheduled: ${task.reminder_time}`);

            // 2. Fetch the user info for this task
            const { data: user, error: userError } = await supabase
                .from('users')
                .select('telegram_id')
                .eq('id', task.user_id)
                .single();

            if (userError || !user) {
                console.error(`  ❌ User ${task.user_id} not found for task ${task.id}. Skipping.`);
                continue;
            }

            if (!user.telegram_id) {
                console.warn(`  ⚠️ User ${task.user_id} has no telegram_id. Skipping.`);
                continue;
            }

            // 3. Send Telegram message
            try {
                await bot.sendMessage(
                    user.telegram_id,
                    `⏰ Reminder: ${task.title}`
                );
                console.log(`  ✅ Message sent to Telegram ID: ${user.telegram_id}`);

                // 4. Update task status to prevent duplicate sending
                const { error: updateError } = await supabase
                    .from('tasks')
                    .update({ status: 'done' }) 
                    .eq('id', task.id);

                if (updateError) {
                    console.error(`  ❌ Failed to mark task ${task.id} as 'done':`, updateError.message);
                } else {
                    console.log(`  🚀 Task ${task.id} status updated to 'done'.`);
                }
            } catch (botError) {
                if (botError.response && botError.response.statusCode === 403) {
                  console.warn(`  ⚠️ Bot was blocked by user ${user.telegram_id}. Skipping.`);
                } else {
                  console.error(`  ❌ Failed to send Telegram message for task ${task.id}:`, botError.message);
                }
            }
        }
    } catch (err) {
        console.error('Unexpected error in scheduler loop:', err.message);
    }
});