# Job Connect (MERN Stack) — One-Click Windows PowerShell Launcher
Write-Host "=== Starting Job Connect MERN Stack Platform ===" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

Write-Host "[1/3] Installing backend dependencies (Express + Mongoose + JWT)..." -ForegroundColor Yellow
Push-Location backend
if (-not (Test-Path "node_modules")) { npm install }
Pop-Location

Write-Host "[2/3] Installing frontend dependencies (React 18 + Vite) & building UI..." -ForegroundColor Yellow
Push-Location frontend
if (-not (Test-Path "node_modules")) { npm install }
npm run build
Pop-Location

Write-Host "[3/3] Launching Job Connect MERN Server at http://127.0.0.1:5000 ..." -ForegroundColor Green
Write-Host "Make sure MongoDB is running locally on mongodb://127.0.0.1:27017 (or update backend/.env MONGO_URI to MongoDB Atlas)." -ForegroundColor Gray
Push-Location backend
npm start
Pop-Location
