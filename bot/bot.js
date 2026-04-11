import TelegramBot from 'node-telegram-bot-api';
import supabase from '../shared/supabaseClient.js';
import dotenv from 'dotenv';
import { askAI, detectIntent } from '../shared/aiUtils.js';

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN is missing in .env');
}

// Single instance initialization
const bot = new TelegramBot(token, { polling: true });

console.log("Bot started once");
console.log('🤖 Telegram bot instance initialized with polling.');

/* BOT COMMANDS & LOGIC */

/* START COMMAND */
bot.onText(/\/start ?(.+)?/, async (msg, match) => {
    const chatId = msg.chat.id.toString();
    const startParam = match[1] ? match[1].trim().toUpperCase() : null;

    try {
        if (startParam) {
            console.log(`[Bot] /start called with parameter: ${startParam}`);
            
            // 1. Find user by connect_code
            const { data: user, error: findError } = await supabase
                .from('users')
                .select('*')
                .eq('connect_code', startParam)
                .maybeSingle();

            if (findError) throw findError;

            if (user) {
                // 2. Ensure Telegram ID is unique (clear it from others first)
                await supabase
                    .from('users')
                    .update({ telegram_id: null })
                    .eq('telegram_id', chatId);

                // 3. Link new user
                await supabase
                    .from('users')
                    .update({ 
                        telegram_id: chatId,
                        connect_code: null,
                        name: msg.chat.first_name || user.name || 'User'
                    })
                    .eq('id', user.id);
                
                const successMsg = user.name 
                    ? `✅ Connected as ${user.name}` 
                    : `✅ Telegram connected successfully`;
                
                return bot.sendMessage(chatId, successMsg);
            } else {
                return bot.sendMessage(chatId, '❌ Invalid or expired connection code.');
            }
        }

        // Normal /start with no code
        const { data: existingUser } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_id', chatId)
            .maybeSingle();

        if (existingUser) {
            bot.sendMessage(chatId, `Welcome back, ${existingUser.name || 'User'}! 🚀\nYour account is active.`);
        } else {
            bot.sendMessage(chatId, "Welcome! 🚀\n\nTo use this bot, please link your account from our website first.\n\nSettings -> Connect Telegram");
        }
    } catch (err) {
        console.error('Error in /start command:', err.message);
        bot.sendMessage(chatId, '⚠️ An error occurred. Please try again later.');
    }
});

/* CONNECT COMMAND */
bot.onText(/\/connect (.+)/, async (msg, match) => {
    const chatId = msg.chat.id.toString();
    const code = match[1].trim().toUpperCase();
    console.log(`[Bot] Received /connect command with code: ${code}`);

    try {
        // 1. Find user by code
        const { data: user, error: findError } = await supabase
            .from('users')
            .select('*')
            .eq('connect_code', code)
            .maybeSingle();

        if (findError) throw findError;

        if (!user) {
            return bot.sendMessage(chatId, '❌ Invalid code. Please generate a new one on our website.');
        }

        // 2. Ensure Telegram ID is unique (clear it from others first)
        await supabase
            .from('users')
            .update({ telegram_id: null })
            .eq('telegram_id', chatId);

        // 3. Link account
        const { error: updateError } = await supabase
            .from('users')
            .update({ 
                telegram_id: chatId,
                connect_code: null 
            })
            .eq('id', user.id);

        if (updateError) throw updateError;

        const successMsg = user.name 
            ? `✅ Connected as ${user.name}` 
            : `✅ Telegram connected successfully`;

        bot.sendMessage(chatId, successMsg);
    } catch (err) {
        console.error('Error in /connect:', err.message);
        bot.sendMessage(chatId, '⚠️ An error occurred during connection.');
    }
});

/* VIEW TASKS */
bot.onText(/\/tasks/, async (msg) => {
    const chatId = msg.chat.id;

    try {
        const { data: user, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_id', chatId.toString())
            .single();

        if (userError || !user) {
            return bot.sendMessage(chatId, 'Please use /start first');
        }

        const { data: tasks, error: tasksError } = await supabase
            .from('tasks')
            .select('*')
            .eq('user_id', user.id);

        if (tasksError) throw tasksError;

        if (!tasks || tasks.length === 0) {
            return bot.sendMessage(chatId, 'No tasks found');
        }

        let text = '📋 Your Tasks:\n\n';
        tasks.forEach((t, i) => {
            text += `${i + 1}. ${t.title} [${t.status}]\n`;
        });

        bot.sendMessage(chatId, text);
    } catch (err) {
        console.error('Error in /tasks command:', err.message);
    }
});

bot.on('message', async (msg) => {
    const chatId = msg.chat.id.toString();
    const text = msg.text;

    // Ignore commands (they are handled by bot.onText)
    if (!text || text.startsWith('/')) return;

    console.log(`[Bot AI] Processing: "${text}" from ${chatId}`);

    try {
        // 1. Auth Check - Find the user by telegram_id
        const { data: user, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_id', chatId)
            .maybeSingle();

        if (userError || !user) {
            return bot.sendMessage(chatId, "Welcome! Please link your account first from our website to use the AI features. 🚀");
        }

        // 2. Intent Detection
        const intent = await detectIntent(text);
        console.log(`[Bot Intent]`, intent);

        if (intent.type === 'add_task') {
            // Create Task
            const { error: taskError } = await supabase
                .from('tasks')
                .insert([{ 
                    user_id: user.id, 
                    title: intent.title, 
                    reminder_time: intent.reminder_time 
                }]);

            if (taskError) throw taskError;
            
            const timeStr = new Date(intent.reminder_time).toLocaleString();
            return bot.sendMessage(chatId, `✅ Task added: "${intent.title}"\n⏰ Scheduled for: ${timeStr}`);

        } else if (intent.type === 'get_tasks') {
            // 3. Direct Database Retrieval (Bypassing AI response)
            const { data: tasks, error: tasksError } = await supabase
                .from('tasks')
                .select('*')
                .eq('user_id', user.id)
                .eq('status', 'pending')
                .order('reminder_time', { ascending: true });

            if (tasksError) throw tasksError;

            if (!tasks || tasks.length === 0) {
                return bot.sendMessage(chatId, "❌ You have no tasks.");
            }

            let responseList = "📋 Your tasks:\n";
            tasks.forEach((t, i) => {
                const timeStr = t.reminder_time 
                    ? new Date(t.reminder_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                    : 'No time';
                responseList += `${i + 1}. ${t.title} - ${timeStr}\n`;
            });
            return bot.sendMessage(chatId, responseList);

        } else {
            // Context-aware Chat
            const chatReply = await askAI(text, user.id);
            return bot.sendMessage(chatId, chatReply);
        }

    } catch (err) {
        console.error('Bot Message Error:', err.message);
        bot.sendMessage(chatId, "⚠️ Sorry, I had trouble processing that message. Please try again.");
    }
});
/* STATUS COMMAND */
bot.onText(/\/status/, async (msg) => {
    const chatId = msg.chat.id;
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_id', chatId.toString())
            .single();

        if (error || !data) {
            bot.sendMessage(chatId, "⚠️ Your account is NOT linked. Use /connect <code> to link it.");
        } else {
            bot.sendMessage(chatId, "✅ Connected as: " + data.name);
        }
    } catch (err) {
        bot.sendMessage(chatId, "⚠️ Error checking status.");
    }
});

bot.on('polling_error', (error) => {
    console.error('Polling error:', error.code, error.message);
});

export default bot;
