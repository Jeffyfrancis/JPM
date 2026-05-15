# Switching App Versions

How to swap to a new Lovable export (e.g. `harmony-hub-main (3)`) and run it locally with the file-based database patch.

## Directory layout

```
D:\Work\Project Management\
├── Database\                       # File-based DB storage lives here
├── db-patch\                       # Patch files + scripts
│   ├── vite-db-plugin.ts
│   ├── storage.ts
│   ├── patch-vite-config.js
│   └── patch-context.js
├── harmony-hub-main (2)\           # Old version
├── harmony-hub-main (3)\           # New version
├── setup-db.bat                    # Applies DB patch + rewrites start-app.bat
└── start-app.bat                   # Launches the currently-configured app
```

## Steps to switch versions

### 1. Drop in the new export

Unzip the new Lovable export so the structure looks like:
`D:\Work\Project Management\harmony-hub-main (N)\harmony-hub-main\...`

### 2. Run the setup script

Open a terminal in `D:\Work\Project Management` and run:

```
setup-db.bat
```

With no arguments, the script **auto-detects the newest version**:

- Picks the folder with the highest `(N)` suffix (e.g. `harmony-hub-main (4)` over `(3)`)
- Falls back to most-recently-modified if no numeric suffix is found

To target a specific folder instead:

```
setup-db.bat "harmony-hub-main (3)"
```

The script will:

1. Detect (or accept) the target version
2. Verify the shared `Database\` folder exists and report the file count
3. Copy `vite-db-plugin.ts` into the app folder
4. Copy `storage.ts` into `src\lib\`
5. Patch `vite.config.ts` to register the DB plugin
6. Patch `src\context\ProjectContext.tsx` to load/save via the shared Database
7. Rewrite `start-app.bat` to point at the new folder

> Do NOT hand-edit `start-app.bat` to switch versions — that skips steps 3–6 and the app will run without the DB patch (page goes blank).

### 3. Database is shared — nothing to copy

The Vite DB plugin in `db-patch\vite-db-plugin.ts` uses a hardcoded relative path:

```ts
const DB_DIR = path.resolve(__dirname, "../../Database");
```

This resolves to `D:\Work\Project Management\Database\` regardless of which app version is active. So **the new app automatically reads/writes the same Database folder as the old one** — do not copy JSON files between versions.

> The "Database Folder Path" setting in the app UI (Settings page) is misleading — it actually controls the attachments folder path (`documentFolderPath`), not the JSON database location. Changing it does NOT switch databases.

### 4. Launch the app

```
start-app.bat
```

This will:

- `cd` into the new app folder
- Run `npm install` if `node_modules` is missing
- Open `http://localhost:8080` in the browser
- Start the Vite dev server

## Upgrade checklist — things to remember

A quick pre-flight before swapping versions. Going through this top-to-bottom takes ~30 seconds and avoids every issue we have hit so far.

### Before running `setup-db.bat`

- [ ] **Stop the running dev server.** Close the cmd window from the previous `start-app.bat`, or kill it via:
  ```powershell
  Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
  ```
  Reason: Vite caches `vite.config.ts` at startup. If the server is alive while you patch, the new DB plugin won't load and HMR alone won't fix it.

- [ ] **Confirm the new export is unzipped to the right structure.** It must be:
  ```
  D:\Work\Project Management\harmony-hub-main (N)\harmony-hub-main\package.json
  ```
  Lovable's zip already has the nested `harmony-hub-main\` inside — just unzip it as-is. If the inner folder is missing, the script will error with "not found".

- [ ] **Make sure the new folder has the highest `(N)` suffix.** Auto-detect sorts numerically: `(10)` beats `(9)`. If you renamed something, the wrong folder might win — pass the name explicitly to be safe.

- [ ] **Do not move, rename, or delete the `Database\` folder.** It's the source of truth for every version. The vite plugin resolves to `..\..\Database` from the app folder; if it moves, all versions go blank.

- [ ] **Do not hand-edit `start-app.bat`.** Always let `setup-db.bat` rewrite it. A manual edit only changes the launch path — it skips the DB patches and the app will start with empty data.

### Running `setup-db.bat`

- [ ] **Run it from the project root** (`D:\Work\Project Management`) so relative paths resolve. Either double-click it, or in a terminal:
  ```
  cd "D:\Work\Project Management"
  setup-db.bat
  ```
  Running it from elsewhere via `.\setup-db.bat` won't break it (paths are absolute inside the script), but is non-standard.

- [ ] **Watch the output.** All four steps should print `OK`. If step 2 or 3 prints `FAILED`, the patch script has a regex problem with this version's source — see [Patcher regression](#if-the-patch-script-misses-something) below.

- [ ] **Verify the DB file count is non-zero.** The script reports e.g. `Found 13 JSON file(s) in shared Database folder`. If it says `0` or `WARNING: Database folder does not exist`, do not launch — your data isn't where it's expected.

### After `setup-db.bat`, before launching

- [ ] **Confirm `start-app.bat` was rewritten** to point at the new folder. Open it and check the `cd /d` line.

- [ ] **First launch will run `npm install`** if `node_modules` doesn't exist — expect a 1–2 minute wait the first time. Subsequent launches are instant.

- [ ] **Hard-refresh the browser** after the page loads (Ctrl+F5). The old version's cached JS/CSS can stick around and cause visual oddities even though the data is correct.

### What carries over automatically (no action needed)

- ✅ All JSON data (projects, tasks, clients, employees, time entries, etc.) — shared `Database\` folder
- ✅ Integration keys / Telegram config — stored in `Database\integrations.json`
- ✅ ID counters — stored in `Database\counters.json`
- ✅ Browser localStorage — same origin (`localhost:8080`) so the browser keeps it

### What does NOT carry over

- ❌ `node_modules\` — each version installs its own (first launch is slow)
- ❌ Any in-app "Database Folder Path" setting (it's mis-labeled and controls attachments only — see note in step 3 above)
- ❌ Code changes you made manually to the old version's `src\` files — Lovable exports are fresh each time

### Safe to ignore

- Old `harmony-hub-main (N-1)\` folders stay on disk. They're safe to keep as backups, or delete once you're confident the new version works.
- The `harmony-hub-main (N).zip` files are the raw exports — keep one for each version if you want a clean fallback.

### If the patch script misses something

The patcher (`db-patch\patch-context.js`) uses regex against Lovable's source. When Lovable changes their template, the regex can fail to match and leave dangling references (symptom: blank page, `ReferenceError` in console).

If this happens:
1. Open `harmony-hub-main (N)\harmony-hub-main\src\context\ProjectContext.tsx`
2. Search for `stored.current`, `loadFromStorage`, or `saveToStorage` — any hits mean the patcher missed them
3. Either hand-fix those references (mirror what was done in the working previous version), or update the regexes in `db-patch\patch-context.js`

## Troubleshooting

**Browser opens but page is blank / connection refused**
The fixed 5-second timeout in `start-app.bat` may be firing before Vite is ready. Refresh the page after a few seconds, or wait for the `VITE ready` message in the terminal before opening manually.

**Port 8080 already in use**
A previous instance is still running. Kill it:

```powershell
Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

**Setup script errors with "not found"**
Make sure the folder name passed to `setup-db.bat` matches the actual folder exactly, including spaces and parentheses, and that it contains an inner `harmony-hub-main\` directory.

**Setup script picked the wrong folder**
Pass the folder name explicitly: `setup-db.bat "harmony-hub-main (3)"`.

**App boots but page is blank after running setup-db.bat**
The patch script may have left the file in a half-patched state. Restart the dev server (the Vite cache needs to clear). If still blank, check the browser console for a `ReferenceError` — that means the patcher missed something. The patch script is at `db-patch\patch-context.js`.
