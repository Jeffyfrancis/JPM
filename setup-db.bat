@echo off
setlocal enabledelayedexpansion
REM ============================================================
REM  Patches a fresh Lovable export to use the shared file-based
REM  Database folder, then points start-app.bat at it.
REM
REM  Usage:
REM    setup-db.bat                       (auto-detect newest)
REM    setup-db.bat "harmony-hub-main (4)" (explicit folder)
REM
REM  Auto-detection picks the folder with the highest (N)
REM  suffix; falls back to most-recently-modified if no
REM  numeric suffix is found.
REM
REM  The Database folder at ..\Database is shared across all
REM  versions via a relative path in vite-db-plugin.ts, so no
REM  data copy is needed - it loads automatically once patched.
REM ============================================================

set "BASE_DIR=D:\Work\Project Management"
set "PATCH_DIR=%BASE_DIR%\db-patch"
set "DB_DIR=%BASE_DIR%\Database"

REM --- Pick the target folder ---
if not "%~1"=="" (
    set "FOLDER_NAME=%~1"
    echo Using folder from argument: !FOLDER_NAME!
) else (
    echo Auto-detecting newest version...
    for /f "usebackq delims=" %%F in (`powershell -NoProfile -Command "Get-ChildItem -Directory -LiteralPath '%BASE_DIR%' -Filter 'harmony-hub-main (*)' | Where-Object { $_.Name -match '\((\d+)\)$' } | Sort-Object { [int]([regex]::Match($_.Name, '\((\d+)\)$').Groups[1].Value) } | Select-Object -Last 1 -ExpandProperty Name"`) do (
        set "FOLDER_NAME=%%F"
    )
    if "!FOLDER_NAME!"=="" (
        echo No numbered folder found, falling back to most recent...
        for /f "usebackq delims=" %%F in (`powershell -NoProfile -Command "Get-ChildItem -Directory -LiteralPath '%BASE_DIR%' -Filter 'harmony-hub-main*' | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty Name"`) do (
            set "FOLDER_NAME=%%F"
        )
    )
)

if "!FOLDER_NAME!"=="" (
    echo ERROR: Could not find any harmony-hub-main folder in %BASE_DIR%
    exit /b 1
)

set "APP_DIR=%BASE_DIR%\!FOLDER_NAME!\harmony-hub-main"

if not exist "%APP_DIR%" (
    echo ERROR: "%APP_DIR%" not found.
    echo Expected structure: !FOLDER_NAME!\harmony-hub-main\package.json
    exit /b 1
)

echo.
echo ============================================================
echo  Target version : !FOLDER_NAME!
echo  App directory  : %APP_DIR%
echo  Database path  : %DB_DIR%
echo ============================================================
echo.

REM --- Verify shared Database folder ---
if not exist "%DB_DIR%" (
    echo WARNING: Database folder does not exist at %DB_DIR%
    echo The app will start with empty data.
) else (
    set "DBCOUNT=0"
    for %%J in ("%DB_DIR%\*.json") do set /a DBCOUNT+=1
    echo Found !DBCOUNT! JSON file(s^) in shared Database folder - they will load automatically.
)
echo.

REM --- Apply patches ---
echo [1/4] Copying db-patch files into app...
copy /Y "%PATCH_DIR%\vite-db-plugin.ts" "%APP_DIR%\vite-db-plugin.ts" >nul
if errorlevel 1 ( echo  ^> FAILED to copy vite-db-plugin.ts & exit /b 1 )
copy /Y "%PATCH_DIR%\storage.ts" "%APP_DIR%\src\lib\storage.ts" >nul
if errorlevel 1 ( echo  ^> FAILED to copy storage.ts & exit /b 1 )
echo  ^> OK

echo [2/4] Patching vite.config.ts...
node "%PATCH_DIR%\patch-vite-config.js" "%APP_DIR%\vite.config.ts"
if errorlevel 1 ( echo  ^> FAILED & exit /b 1 )

echo [3/4] Patching ProjectContext.tsx...
node "%PATCH_DIR%\patch-context.js" "%APP_DIR%\src\context\ProjectContext.tsx"
if errorlevel 1 ( echo  ^> FAILED & exit /b 1 )

echo [4/4] Rewriting start-app.bat to launch !FOLDER_NAME!...
> "%BASE_DIR%\start-app.bat" (
    echo @echo off
    echo cd /d "%APP_DIR%"
    echo if not exist node_modules ^(
    echo     echo Installing dependencies...
    echo     npm install
    echo ^)
    echo start "" /B cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:8080"
    echo npm run dev
)
echo  ^> OK

echo.
echo ============================================================
echo  Done! Run start-app.bat to launch.
echo  All data from the shared Database folder will load
echo  automatically - no data copy needed.
echo ============================================================

endlocal
