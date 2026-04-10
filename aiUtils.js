import supabase from './supabaseClient.js';
import dotenv from 'dotenv';
dotenv.config();

/**
 * Shared AI Utility for general conversations with Memory
 */
export async function askAI(message, userId = null, chatId = null) {
    let chatHistory = [];

    try {
        // 1. If we have a chat session, fetch last 20 messages for context
        if (chatId) {
            // Fetch last 20 messages for THIS SPECIFIC CHAT (newest first)
            const { data: history } = await supabase
                .from('messages')
                .select('role, content')
                .eq('chat_id', chatId)
                .order('created_at', { ascending: false })
                .limit(20);

            if (history) {
                // Reverse to get chronological order (oldest first)
                chatHistory = history.reverse().map(h => ({
                    role: h.role,
                    content: h.content
                }));
            }
        }

        // 2. Prepare Messages for Groq
        const groqMessages = [
            { 
                role: 'system', 
                content: 'You are Task AI, a productivity assistant. You help users manage tasks, reminders, and schedules. Return clean and short responses.' 
            },
            ...chatHistory,
            // If we didn't save yet in this specific utility flow, include the current message
            { role: 'user', content: message }
        ];

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: groqMessages,
                temperature: 0.7,
                max_tokens: 300,
                stream: false
            })
        });

        const result = await response.json();

        if (result.error) {
            console.error('[Groq API Failure]', result.error);
            return 'AI is temporarily unavailable';
        }

        return result.choices[0].message.content;

    } catch (err) {
        console.error('[askAI System Error]', err.message);
        return 'AI is temporarily unavailable';
    }
}

/**
 * Specialized utility for intent detection and task extraction
 */
export async function detectIntent(message) {
    const now = new Date();
    const systemPrompt = `You are a task management extraction AI. Analyze the user's message and determine their intent.
- If the user wants to ADD a task (e.g., "remind me to...", "buy milk at 7pm"), return JSON: { "type": "add_task", "title": "...", "reminder_time": "ISO_DATETIME" }.
- If the user wants to LIST/SHOW their tasks (e.g., "my tasks", "today tasks", "what do I have"), return JSON: { "type": "get_tasks" }.
- If the user is just CHATTING, return JSON: { "type": "chat", "reply": "..." }.

CURRENT SERVER TIME: ${now.toISOString()}
IMPORTANT: Translate relative times (like 'tomorrow', 'at 7pm', 'in 5 mins') into proper ISO format based on the CURRENT SERVER TIME.
ONLY return valid JSON. Do not include any other explanations.`;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                temperature: 0.7,
                max_tokens: 300,
                stream: false
            })
        });

        const result = await response.json();
        
        if (result.error) {
            console.error('[Groq Intent Error]', result.error);
            return { type: 'chat', reply: 'AI is temporarily unavailable' };
        }
        
        const content = result.choices[0].message.content.trim();
        const jsonStr = content.replace(/```json/g, '').replace(/```/g, '').trim();
        
        return JSON.parse(jsonStr);
    } catch (err) {
        console.error('[detectIntent Critical Error]', err.message);
        return { type: 'chat', reply: 'AI is temporarily unavailable' };
    }
}
