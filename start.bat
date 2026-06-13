@echo off
echo ============================================
echo   ComplianceAI - Document Reviewer Startup
echo ============================================
echo.

REM Check if .env exists
if not exist "backend\.env" (
    echo [ERROR] backend\.env not found!
    echo Please copy backend\.env.example to backend\.env and add your ANTHROPIC_API_KEY
    pause
    exit /b 1
)

echo [1/3] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Backend install failed
    pause
    exit /b 1
)
cd ..

echo.
echo [2/3] Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Frontend install failed
    pause
    exit /b 1
)
cd ..

echo.
echo [3/3] Starting servers...
echo.
echo Backend will run on: http://localhost:3001
echo Frontend will run on: http://localhost:3000
echo.

start "ComplianceAI Backend" cmd /k "cd backend && node server.js"
timeout /t 3 /nobreak > nul
start "ComplianceAI Frontend" cmd /k "cd frontend && npm start"

echo.
echo Both servers are starting...
echo Open http://localhost:3000 in your browser
echo Press any key to exit this window
pause
