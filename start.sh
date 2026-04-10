#!/bin/bash

# Function to kill background processes on exit
cleanup() {
    echo "Stopping servers..."
    kill $(jobs -p)
    exit
}

trap cleanup SIGINT SIGTERM

echo "🚀 Starting Task AI (Backend + Frontend)..."

# 1. Start Backend in background
echo "Starting Backend on http://localhost:3000..."
node index.js &

# 2. Wait a moment for backend to initialize
sleep 2

# 3. Start Frontend
echo "Starting Frontend on http://localhost:5173..."
cd frontend && npm run dev
