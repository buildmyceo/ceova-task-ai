import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import supabase from '../shared/supabaseClient.js';
import { askAI, detectIntent } from '../shared/aiUtils.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const router = express.Router();

/* TEST ROUTE */
router.get('/', (req, res) => {
    res.send('Server running');
});

router.get('/health-db', async (req, res) => {
    const { data, error } = await supabase.from('users').select('id').limit(1);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ status: 'ok', data });
});

/* ADD TASK */
router.post('/add-task', async (req, res) => {
    const { user_id, title, reminder_time } = req.body;

    const { data, error } = await supabase
        .from('tasks')
        .insert([{ user_id, title, reminder_time }]);

    if (error) return res.status(400).json({ error });

    res.json({ data });
});

/* GET TASKS */
router.get('/tasks/:user_id', async (req, res) => {
    const { user_id } = req.params;

    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user_id);

    if (error) return res.status(400).json({ error });

    res.json({ data });
});

/* COMPLETE TASK */
router.post('/complete-task', async (req, res) => {
    const { task_id } = req.body;

    const { data, error } = await supabase
        .from('tasks')
        .update({ status: 'done' })
        .eq('id', task_id);

    if (error) return res.status(400).json({ error });

    res.json({ data });
});

/* GET USER DETAILS */
router.get('/user/:id', async (req, res) => {
    const { id } = req.params;
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
});

/* CREATE USER (Google Auth) */
router.post('/create-user', async (req, res) => {
    try {
        const { auth_id, email } = req.body;

        if (!auth_id || !email) {
            return res.status(400).json({ error: 'auth_id and email are required' });
        }

        // 1. Check if user already exists
        const { data: existingUser, error: fetchError } = await supabase
            .from('users')
            .select('*')
            .eq('auth_id', auth_id)
            .maybeSingle();

        if (fetchError) {
            return res.status(500).json({ error: fetchError.message });
        }

        // 2. If exists, return that user
        if (existingUser) {
            return res.json({ user: existingUser });
        }

        // 3. If not, create new user
        const { data: newUser, error: insertError } = await supabase
            .from('users')
            .insert([{ auth_id, name: email }])
            .select()
            .single();

        if (insertError) {
            return res.status(500).json({ error: insertError.message });
        }

        res.json({ user: newUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* GENERATE CONNECT CODE */
router.post('/generate-code', async (req, res) => {
    const { user_id } = req.body;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();

    const { error } = await supabase
        .from('users')
        .update({ connect_code: code })
        .eq('id', user_id);

    if (error) return res.status(400).json({ error });

    res.json({ code });
});

/* CHAT SESSIONS */
router.get('/chats/:user_id', async (req, res) => {
    try {
        const { user_id } = req.params;
        const { data: chats, error } = await supabase
            .from('chats')
            .select('*')
            .eq('user_id', user_id)
            .order('created_at', { ascending: false });

        if (error) throw error;
        res.json({ chats });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch chats' });
    }
});

router.post('/chats', async (req, res) => {
    try {
        const { user_id, title } = req.body;
        const { data: chat, error } = await supabase
            .from('chats')
            .insert([{ user_id, title: title || 'New Chat' }])
            .select()
            .single();

        if (error) throw error;
        res.json({ chat });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create chat' });
    }
});

/* PRODUCTIVITY CHAT */
router.post('/chat', async (req, res) => {
    try {
        const { user_id, chat_id, message } = req.body;
        if (!message) return res.status(400).json({ error: 'Message is required' });

        // 1. Save User Message immediately (tied to chat_id)
        const { error: userMsgError } = await supabase
            .from('messages')
            .insert({ user_id, chat_id, role: 'user', content: message });
        
        if (userMsgError) console.error('[DB Error] Failed to save user message:', userMsgError.message);

        // 2. Detect Intent
        const intent = await detectIntent(message);
        let reply = '';

        // 3. Handle based on intent type
        if (intent.type === 'add_task') {
            const { error: taskError } = await supabase
                .from('tasks')
                .insert([{ user_id, title: intent.title, reminder_time: intent.reminder_time }]);

            if (taskError) throw taskError;
            
            const timeStr = new Date(intent.reminder_time).toLocaleString();
            reply = `✅ Task added: "${intent.title}"\n⏰ Scheduled for: ${timeStr}`;

        } else if (intent.type === 'get_tasks') {
            const { data: tasks, error: tasksError } = await supabase
                .from('tasks')
                .select('*')
                .eq('user_id', user_id)
                .eq('status', 'pending')
                .order('reminder_time', { ascending: true });

            if (tasksError) throw tasksError;

            if (!tasks || tasks.length === 0) {
                reply = "❌ You have no pending tasks.";
            } else {
                let responseList = "📋 Your tasks:\n";
                tasks.forEach((t, i) => {
                    const timeStr = t.reminder_time 
                        ? new Date(t.reminder_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                        : 'No time';
                    responseList += `${i + 1}. ${t.title} - ${timeStr}\n`;
                });
                reply = responseList;
            }

        } else {
            // Context-aware Chat (Isolated to chatId)
            reply = await askAI(message, user_id, chat_id);
        }

        // 4. Save AI Reply before responding
        const { error: assistantMsgError } = await supabase
            .from('messages')
            .insert({ user_id, chat_id, role: 'assistant', content: reply });
        
        if (assistantMsgError) console.error('[DB Error] Failed to save assistant reply:', assistantMsgError.message);

        // 5. Intelligent Title Update (if chat is still named "New Chat")
        if (chat_id) {
            const { data: currentChat } = await supabase.from('chats').select('title').eq('id', chat_id).single();
            if (currentChat && currentChat.title === 'New Chat') {
                const newTitle = message.length > 25 ? message.substring(0, 25) + '...' : message;
                await supabase.from('chats').update({ title: newTitle }).eq('id', chat_id);
            }
        }

        res.json({ reply, intent: intent.type });

    } catch (err) {
        console.error('Chat API Error:', err.message);
        res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
});

/* CHAT MESSAGES BY THREAD */
router.get('/messages/chat/:chat_id', async (req, res) => {
    try {
        const { chat_id } = req.params;
        const { data: messages, error } = await supabase
            .from('messages')
            .select('role, content, created_at')
            .eq('chat_id', chat_id)
            .order('created_at', { ascending: true })
            .limit(100);

        if (error) throw error;
        console.log(`[DB Sync] Fetched ${messages.length} messages for chat ${chat_id}`);
        res.json({ messages });
    } catch (err) {
        console.error('Fetch Thread History Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch thread history' });
    }
});

/* LEGACY USER HISTORY (Keep for Telegram or global view) */
router.get('/messages/:user_id', async (req, res) => {
    try {
        const { user_id } = req.params;
        const { data: messages, error } = await supabase
            .from('messages')
            .select('role, content, created_at')
            .eq('user_id', user_id)
            .order('created_at', { ascending: true })
            .limit(50);

        if (error) throw error;
        console.log(`[DB Sync] Fetched ${messages.length} messages for user ${user_id}`);
        res.json({ messages });
    } catch (err) {
        console.error('Fetch History Error:', err.message);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

/* Mount all routes under /api */
app.use('/api', router);

/* Local development only — Vercel runs serverless, no listen needed */
if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

export default app;
