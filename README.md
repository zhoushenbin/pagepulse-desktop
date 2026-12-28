# PagePulse Desktop

**PagePulse Desktop** is a cross-platform Electron + Playwright desktop application for automated web change monitoring, structured data extraction, deterministic AI executive diff briefings, and formatted Excel/CSV reporting.

Designed with **zero native C++ build dependencies** (`node-gyp`-free), it builds cleanly on macOS, Windows, and GitHub Actions CI runners without ABI rebuild issues.

---

## Key Capabilities

### 1. Built-In Live Demo Sandbox (`v1` Baseline <-> `v2` Updated)
- Runs an embedded HTTP server bound to an ephemeral `127.0.0.1` localhost port inside the Electron main process.
- Serves two realistic B2B targets with both live JSON API payloads and rendered HTML DOM:
  - **CloudMetrics Pro Pricing** (`v1` -> `v2` updates Pro price `$49/mo -> $69/mo`, expands seat quotas, adds `API Webhooks` and `SAML SSO & Audit Logs`).
  - **NordicGear Store Catalog** (`v1` -> `v2` drops flagship jacket `$229 -> $189`, flips trekking poles from `In Stock -> Out of Stock`, adds 1 new SKU).
- One-click **`Sandbox Site: v1 (Baseline) / v2 (Updated)`** toggle in the top command bar lets evaluators trigger live upstream changes on demand.

### 2. Dual-Path Playwright Extraction Engine
- Automatically detects system **Google Chrome / Microsoft Edge / Chromium** on macOS, Windows, and Linux (`playwright-core` without bloated browser downloads).
- Supports **Headless** and **Watch Live** browser modes.
- **Network JSON Interception First + DOM Selector Fallback**:
  1. Listens to same-origin `application/json` responses for clean structured extraction (`network-json`).
  2. Falls back to custom CSS selectors or semantic DOM card parsing (`dom-fallback`) when a site renders server-side HTML.
- Captures a `1280x800` viewport PNG screenshot on every run (including timeout/error diagnostics) with per-monitor concurrency locking.

### 3. Field-Level Snapshot Diff & Zero-Key AI Briefing
- Compares each captured snapshot against the previous verified baseline item-by-item and field-by-field (`ADDED`, `CHANGED`, `REMOVED`).
- Generates a deterministic **Zero-Key AI Executive Summary** with Impact classification (`HIGH` / `MEDIUM` / `LOW`), quantified findings (e.g., `+40.8%` price shift or stockout alert), and recommended commercial actions.

### 4. Styled Multi-Sheet Excel & CSV Export
- Powered by `exceljs`, exports a formatted `.xlsx` workbook with three sheets:
  1. `Executive Summary` (Impact badges, headlines, findings, recommended actions)
  2. `Latest Extracted Items` (Frozen header, AutoFilter, clickable source hyperlinks)
  3. `Change Diff Log` (Color-coded `ADDED` / `CHANGED` / `REMOVED` audit trail)
- Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`) across both `.xlsx` and `.csv` exports.

### 5. Security & SSRF Guardrails
- Context-isolated Electron preload bridge (`contextIsolation: true`, `nodeIntegration: false`).
- Custom monitor modal enforces `https://` public URLs and blocks loopback, localhost, `.local`/`.internal` hostnames, and RFC1918/link-local IP ranges (permitting only the app's own ephemeral sandbox port).

---

## Architecture Overview

```text
src/
├── shared/
│   └── types.ts                 # Shared domain contracts (Monitor, Snapshot, Diff, AiSummary)
├── main/
│   ├── index.ts                 # Electron main process, IPC handlers, concurrency locks
│   ├── services/
│   │   ├── sandboxServer.ts     # Ephemeral 127.0.0.1 HTTP + JSON sandbox (v1 <-> v2)
│   │   ├── browserDetector.ts   # Cross-platform system Chrome/Edge/Chromium detector
│   │   ├── playwrightScraper.ts # Network JSON intercept + DOM fallback + PNG capture
│   │   ├── diffEngine.ts        # Field-level snapshot diff engine
│   │   ├── aiSummary.ts         # Deterministic Zero-Key AI briefing generator
│   │   ├── excelExporter.ts     # Formula-safe styled ExcelJS & CSV exporter
│   │   └── storage.ts           # Atomic write-temp-then-rename JSON store + PNG directory
│   └── utils/
│       └── urlValidator.ts      # HTTPS + SSRF URL validation
├── preload/
│   └── index.ts                 # Strictly typed contextBridge API
└── renderer/
    └── src/
        ├── App.tsx              # Desktop command shell, KPI strip, theme & sandbox toggles
        └── components/          # DiffSummaryTab, ExtractedTableTab, EvidenceHistoryTab, Modal
```

---

## Quick Start

### Prerequisites
- **Node.js 20+** (CI runs on Node 22)
- **Google Chrome** or **Microsoft Edge** installed locally

### Development & Testing

```bash
# Install dependencies (no Playwright browser binary download needed)
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# Run TypeScript typecheck
npm run typecheck

# Run unit tests (Diff engine, SSRF validator, AI summary, ExcelJS export)
npm test

# Launch the Electron desktop app in development mode
npm run dev

# Build production Electron bundles
npm run build
```

### Packaging Desktop Installers
Unsigned open-source installers are built via `electron-builder` (automated on push via `.github/workflows/ci-build.yml`):

```bash
# macOS (.dmg & .zip)
npm run package:mac

# Windows (NSIS .exe & Portable .exe)
npm run package:win
```
