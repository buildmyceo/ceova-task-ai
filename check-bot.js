import bot from './bot.js';

bot.getMe().then((me) => {
    console.log('Bot is healthy:', me.username);
    process.exit(0);
}).catch((err) => {
    console.error('Bot failed:', err.message);
    process.exit(1);
});
