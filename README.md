# Harmony Hub — Local DB Patch

Tooling that turns a fresh **Lovable** export of the Harmony Hub project-management app into a fully local, file-based-database build that runs on your own machine.

The Lovable export ships with in-memory state (data wipes on refresh). This repo adds:

- A small Vite plugin that exposes `/api/db/*` endpoints reading and writing JSON files in a shared `Database/` folder
- A patched `ProjectContext` that loads/saves through those endpoints instead of localStorage
- A one-shot `setup-db.bat` that applies the patch to any version of the export
- A `start-app.bat` that boots the dev server and auto-opens the browser

The result is a single-user desktop app: launch one batch file, edit projects/tasks in your browser, data persists across restarts as JSON on disk.

---

## What's in this repo

```
.
├── db-patch/                       Patch source + scripts
│   ├── vite-db-plugin.ts             Vite middleware: GET/PUT /api/db/<collection>
│   ├── storage.ts                    Client-side loadCollection / saveCollection
│   ├── patch-vite-config.js          Registers dbPlugin() in the app's vite.config
│   └── patch-context.js              Rewrites ProjectContext.tsx to use loadCollection
├── setup-db.bat                    Applies the patch (auto-detects newest export)
├── start-app.bat                   Launches the currently-patched app
├── SWITCHING-APP-VERSIONS.md       Step-by-step upgrade guide + checklist
└── README.md / LICENSE / .gitignore
```

Not tracked (gitignored): `Database/` (your data), `harmony-hub-main (N)/` (unzipped exports), `*.zip`, `node_modules`.

---

## Prerequisites

- Windows (the batch scripts are PowerShell-flavoured `.bat`)
- Node.js 18 or later
- A fresh Lovable export of the Harmony Hub project, unzipped into this repo as `harmony-hub-main (N)/harmony-hub-main/...`

---

## Quick start

```cmd
git clone <this-repo> "Project Management"
cd "Project Management"

REM 1. Drop your Lovable export here so the structure is:
REM    .\harmony-hub-main (1)\harmony-hub-main\package.json

REM 2. Apply the DB patch (auto-detects the newest export)
setup-db.bat

REM 3. Launch
start-app.bat
```

The app opens at `http://localhost:8080`. Data is persisted to `Database\*.json` in this folder.

---

## Upgrading to a new Lovable export

When Lovable emits a new export (e.g. `harmony-hub-main (4)`), unzip it next to the others and run `setup-db.bat` again. It picks the highest-numbered folder, applies the patches, and rewrites `start-app.bat` to point at the new version.

Full checklist with troubleshooting steps lives in [SWITCHING-APP-VERSIONS.md](./SWITCHING-APP-VERSIONS.md).

---

## How the patch works

1. `vite-db-plugin.ts` registers a Vite middleware on `/api/db/<collection>`. `GET` reads `Database/<collection>.json`, `PUT` writes it. The path is hardcoded relative to the app folder (`../../Database`), so every patched version reads the same shared data.
2. `storage.ts` exposes `loadCollection(name)` / `saveCollection(name, data)` — small `fetch` wrappers.
3. `patch-vite-config.js` adds `dbPlugin()` to the app's Vite plugin list.
4. `patch-context.js` rewrites `ProjectContext.tsx`: strips its `localStorage` ref, replaces the single `saveToStorage` `useEffect` with one `load()` effect plus per-collection save effects.

There is no production build — this only runs under `npm run dev`. See [SWITCHING-APP-VERSIONS.md § Hosting](./SWITCHING-APP-VERSIONS.md) for notes on moving to a real backend.

---

## License

MIT — see [LICENSE](./LICENSE).
