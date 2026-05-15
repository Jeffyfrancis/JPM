@echo off
cd /d "D:\Work\Project Management\harmony-hub-main (3)\harmony-hub-main"
if not exist node_modules (
    echo Installing dependencies...
    npm install
)
start "" /B cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:8080"
npm run dev
