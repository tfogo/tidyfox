# Developing TidyFox

Notes for building and changing TidyFox. It's a side project that isn't actively maintained, so pull requests may not be reviewed; forking is the way to make it your own.

## Repository layout

```
tidyfox/
├── src/              # App frontend (React + TypeScript)
├── src-tauri/        # App backend (Rust, Tauri 2): scanning, deletion, permissions
├── design-system/    # "Vulpes" component library shared by the app and the website (@vulpes)
├── website/          # tidyfox.app (Vite + React, Cloudflare Pages); imports app components via @app
├── public/           # Static assets for the app frontend
├── scripts/          # Release and utility scripts
└── .github/          # CI and release workflows
```

## From a fresh clone

You need macOS with Xcode Command Line Tools (`xcode-select --install`), [Rust](https://rustup.rs/) (stable) and Node.js 22 (see [`.node-version`](.node-version); fnm switches to it automatically, nvm users run `nvm use 22`).

```bash
git clone https://github.com/tfogo/tidyfox.git
cd tidyfox
npm ci                    # JavaScript dependencies
npm run tauri dev         # run the app with hot reload
```

Things to know:

- **Node 22 for tests.** Run Vitest with Node 22. Under Node 25 and later, jsdom's `localStorage` is unavailable and many tests fail with `TypeError ... reading 'clear'`.
- **Linux.** The Rust tests (`npm run test:rust`) also run on Linux if Tauri's [Linux prerequisites](https://v2.tauri.app/start/prerequisites/#linux) are installed; macOS-only code isn't compiled there, so CI also builds and tests on macOS.
- **Website.** `website/` imports the app's components (`@app` → `src/`) and the design system (`@vulpes` → `design-system/src/lib`), so install the root dependencies before building it: `npm ci`, then `cd website && npm ci && npm run build`.
- **Local builds share state with an installed TidyFox** (same bundle identifier): preferences and WebKit storage. `scripts/fresh-start.sh` and `scripts/reset-permissions.sh` reset the installed app's data and permissions.

## Commands

| Command | What it does |
|---|---|
| `npm run tauri dev` | Run the app with hot reload (frontend + backend) |
| `npm run dev` | Vite dev server only (frontend in a browser; Tauri calls won't work) |
| `npm run build` | Typecheck and build the frontend |
| `npm run tauri build` | Build `TidyFox.app` and a DMG (unsigned unless `APPLE_SIGNING_IDENTITY` is set) |
| `./scripts/open-app.sh` | Open the built `TidyFox.app` |
| `cd website && npm ci && npm run build` | Build the website into `website/dist/` (after the root `npm ci`) |
| `npm run test:run` | Run all frontend tests once (Vitest) |
| `npm test` | Vitest in watch mode |
| `npm run test:unit` / `test:components` / `test:integration` | Run one group of frontend tests |
| `npm run test:coverage` | Frontend tests with coverage (`coverage/`) |
| `npm run test:rust` | Rust backend tests (`cargo test --lib` in `src-tauri/`) |
| `npm run test:rust:coverage` | Rust tests with coverage (needs `cargo-llvm-cov`) |
| `npm run test:all` | Frontend and Rust tests with coverage (`scripts/test-all.sh`) |
| `npm run test:all:quick` | Frontend and Rust tests without coverage |
| `npm run ds:dev` | Run the design-system playground (run `npm ci` in `design-system/` first) |
| `npx vitest run src/path/to/file.test.ts` | Run one frontend test file |
| `cd src-tauri && cargo test <name>` | Run matching Rust tests |
| `./scripts/fresh-start.sh` | Reset the installed app's data (first-run state, settings, caches) |
| `./scripts/reset-permissions.sh` | Reset TidyFox's macOS permissions (Full Disk Access) |
| `./scripts/generate-third-party-licenses.sh` | Regenerate `THIRD_PARTY_LICENSES.md` after dependency changes |
| `python3 scripts/generate-icon.py <artwork.png>` | Regenerate the app icons in `src-tauri/icons/` from 1024×1024 artwork (needs Pillow and macOS `iconutil`) |

Release scripts (`scripts/bump-version.sh`, `scripts/release-notes.js`) are described in [RELEASING.md](RELEASING.md).

## Before committing

- Run `npm run build`, `npm run test:run` and `npm run test:rust`. CI runs the same checks on pull requests and pushes to `main`, plus the website build.
- Add tests for bug fixes and new behavior, especially anything near deletion (see below).
- If you change dependencies, run `./scripts/generate-third-party-licenses.sh` and commit `THIRD_PARTY_LICENSES.md`.
- User-facing changes get a line in [CHANGELOG.md](CHANGELOG.md) under the next version.

## Deletion safety

TidyFox deletes files permanently, so changes to what gets selected or deleted need extra care. These files decide what is deleted:

- `src-tauri/src/lib.rs` (`delete_files` / `delete_files_sync`, protected paths, Docker cleanup)
- `src-tauri/src/junk.rs`, `src-tauri/src/duplicates.rs`, `src-tauri/src/large_files.rs`, `src-tauri/src/disk_explorer.rs` (what scans offer and pre-select)
- `src/utils.ts` (frontend protected-path checks), `src/App.tsx` (Clean and Delete flows), `src/components/DiskExplorerPage.tsx`
- `src/App.test.tsx`, `src/integration/deletion-safety.test.tsx`

What the tests cover today:

- `src/App.test.tsx` renders the real `App` with a mocked Tauri backend and covers the app flows: first run (Permission screen, the single automatic Smart Scan), Smart Scan review and **Clean**, and the Disk Explorer **Delete** confirmation.
- `src/integration/deletion-safety.test.tsx` covers the selection helpers re-implemented in `src/test/mocks/scanResults.ts`, not `App` itself.
- The backend's `delete_files_sync` has characterization tests in `src-tauri/src/lib.rs` (protected paths, whole-request rejection, the active log file).

Rules:

- Never weaken or remove a protected path.
- A change that alters what is selected or deleted needs a test that shows the new behavior, and a commit message explaining why it's safe.
- Tests must only delete inside temporary directories they create.
