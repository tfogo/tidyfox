# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Git Workflow

- When asked to commit, always commit **all** changes (staged and unstaged), not just a subset.

## Project Overview

TidyFox is a free, open-source (MIT) macOS disk cleanup utility built with **Tauri 2** (Rust backend + React/TypeScript frontend). It scans for junk files, duplicates, large files, and visualizes disk usage. It's an unmaintained side project: no support, no updater, and the app makes no network requests (keep it that way).

## Setup

- Node 22 (`.node-version`). Vitest fails under Node 25+ (jsdom `localStorage`); use Node 22.
- `npm ci` — install dependencies

## Common Commands

### Development
- `npm run tauri dev` — Run app with hot reload (frontend + backend)
- `npm run dev` — Vite dev server only (frontend)

### Building
- `npm run build` — TypeScript check + Vite build (frontend only)
- `npm run tauri build` — Build production app (unsigned unless `APPLE_SIGNING_IDENTITY` is set; releases are built by `.github/workflows/release.yml`, see RELEASING.md)

### Testing
- `npm run test:run` — Run all Vitest tests once
- `npm run test` — Vitest in watch mode
- `npm run test:unit` — Unit tests only (utils, breadcrumbs)
- `npm run test:components` — Component tests only
- `npm run test:integration` — Integration tests only
- `npm run test:rust` — Rust backend tests (`cargo test --lib` in src-tauri/)
- `npm run test:coverage` — Vitest with coverage report
- `npm run test:all` — Full test suite (frontend + Rust + coverage)
- `npm run test:all:quick` — Frontend + Rust tests without coverage

### Running a Single Test
- Frontend: `npx vitest run src/path/to/file.test.ts`
- Rust: `cd src-tauri && cargo test test_name`

### Utility Scripts
- `./scripts/bump-version.sh <version>` — Update version across package.json, package-lock.json, tauri.conf.json, Cargo.toml, Cargo.lock
- `./scripts/fresh-start.sh` — Reset the installed app's data (first-run state, settings, caches)
- `./scripts/generate-third-party-licenses.sh` — Regenerate THIRD_PARTY_LICENSES.md after dependency changes

## Architecture

### Frontend → Backend Communication
The React frontend calls Rust functions via **Tauri IPC commands** (`@tauri-apps/api`). Commands are defined in `src-tauri/src/lib.rs` and invoked from React components using `invoke()`.

### Frontend (`src/`)
- **`App.tsx`** — Central hub: routing, state, permission screen, first-run Smart Scan. This is a large file that manages all top-level app state.
- **`App.test.tsx`** — App-level tests with a mocked Tauri backend (first run, Smart Scan Clean, Disk Explorer delete confirmation)
- **`components/`** — Page components (HomePage, DiskExplorerPage, JunkScannerPage, DuplicatesPage, LargeFilesPage, ScanEverythingPage, SettingsPage)
- **`types.ts`** — Shared TypeScript interfaces for all data structures
- **`demoData.ts`** — Mock data for UI development without the Rust backend
- **`hooks/useSettings.ts`** — Persistent settings management

### Backend (`src-tauri/src/`)
- **`lib.rs`** — Tauri command exports, disk info queries, category breakdown, deletion
- **`disk_explorer.rs`** — Treemap data generation with dev-mode caching
- **`junk.rs`** — Cache/log/temp file scanning with protected paths and safety checks
- **`large_files.rs`** — Large file discovery and sorting
- **`duplicates.rs`** — Content-based duplicate detection (size grouping, then xxHash3-128)
- **`logging.rs`** — Structured file logging with rotation and privacy-aware path hashing
- **`permissions.rs`** — macOS Full Disk Access permission checks

### Website (`website/`)
Marketing site (Vite + React) deployed to Cloudflare Pages. It imports app components via `@app` (→ `src/`) and the design system via `@vulpes`, so it needs the root `npm ci` before its own.

## Key Patterns

- **Dev/Demo modes**: `devModeEnabled`/debug builds enable demo data and developer tools; `demoModeEnabled` uses mock data from `demoData.ts` instead of real scans
- **Protected paths**: The junk scanner in `junk.rs` has safety checks to prevent deleting critical files (TidyFox app data, system files); `lib.rs` and `src/utils.ts` refuse protected paths. Never weaken them (see DEVELOPMENT.md, "Deletion safety").
- **Version consistency**: Version must match across `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml` — use `bump-version.sh` to update them
- **Privacy-aware logging**: File paths are hashed in logs (`logging.rs`) to protect user privacy
- **Bundle identifier**: `com.tidyfox.tidyfox` must not change (installed copies keep their settings and Full Disk Access under it)

## Tech Stack Reference

- **Frontend**: React 19, TypeScript, Vite 7, Vitest
- **Backend**: Rust, Tauri 2, tokio, rayon, sysinfo, walkdir, xxhash-rust (xxHash3, duplicates), sha2 (log path hashing)
- **Visualization**: custom treemap (`src/components/Treemap.tsx`, `src/lib/treemapLayout.ts`)
- **Distribution**: signed, notarized DMG on GitHub Releases (`.github/workflows/release.yml`, see RELEASING.md); no auto-updates
- **Infrastructure**: Cloudflare Pages (website), GitHub Actions (CI, releases)
