#!/bin/bash

echo "============================================"
echo "  ComplianceAI - Document Reviewer Startup"
echo "============================================"
echo ""

# Check if .env exists
if [ ! -f "backend/.env" ]; then
    echo "❌ backend/.env not found!"
    echo "Please copy backend/.env.example to backend/.env and add your ANTHROPIC_API_KEY"
    exit 1
fi

echo "✅ Environment file found"
echo ""

echo "[1/3] Installing backend dependencies..."
cd backend && npm install
if [ $? -ne 0 ]; then
    echo "❌ Backend install failed"
    exit 1
fi
cd ..

echo ""
echo "[2/3] Installing frontend dependencies..."
cd frontend && npm install
if [ $? -ne 0 ]; then
    echo "❌ Frontend install failed"
    exit 1
fi
cd ..

echo ""
echo "[3/3] Starting servers..."
echo ""
echo "🔵 Backend: http://localhost:3001"
echo "🟢 Frontend: http://localhost:3000"
echo ""

# Start backend in background
cd backend
node server.js &
BACKEND_PID=$!
cd ..

echo "⏳ Waiting for backend to start..."
sleep 3

# Start frontend
cd frontend
BROWSER=none npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ Both servers running!"
echo "   Open http://localhost:3000 in your browser"
echo ""
echo "Press Ctrl+C to stop both servers"

# Trap Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; echo 'Servers stopped'; exit 0" INT

wait
