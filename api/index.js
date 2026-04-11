// Vercel Serverless Function entry point
// Re-exports the Express app for Vercel to use as a handler
import app from '../backend/index.js';

export default app;
