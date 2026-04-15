# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A Chrome extension (Manifest V3) called **Storage Manager** that lets users view, add, edit, delete, import, and export storage data (localStorage, sessionStorage, cookies) for the active browser tab.

## Build and Development

```bash
pnpm install         # install dependencies
pnpm build           # compile to dist/ — load dist/ as an unpacked extension
pnpm dev             # watch mode — rebuilds on save, then reload in chrome://extensions
pnpm typecheck       # type-check without building
pnpm lint            # ESLint
pnpm format          # Prettier
```

To load in Chrome: `chrome://extensions` → Enable **Developer mode** → **Load unpacked** → select `dist/`.

## Architecture

Source lives in `src/`, compiled to `dist/` by Vite.

```
src/
  popup.ts              — entry point: bootstrap, tab switching, language, storage selector
  types.ts              — Lang, TabName, ToastType, StorageSnapshot, StorageType, UserSettings
  tabs/
    add.ts              — Add / Edit tab
    view.ts             — List tab
    export.ts           — Export JSON tab (auto-copy toggle)
    import.ts           — Import JSON tab (auto-paste toggle)
  components/
    toggle-row.ts       — reusable toggle switch DOM factory
    icon-button.ts      — reusable icon button factory
  utils/
    i18n.ts             — i18next setup, t(), applyI18n(), setCurrentLang()
    page-storage.ts     — chrome.scripting wrappers for localStorage/sessionStorage/cookies
    settings.ts         — loadSettings(), saveSetting() via chrome.storage.local
    ui.ts               — showMessage(), friendlyError(), escapeHtml(), createIcon()
  locales/
    en.json             — English strings
    vi.json             — Vietnamese strings
```

## Critical Constraints

**No closures in injected functions.** Functions passed to `chrome.scripting.executeScript` in `page-storage.ts` cannot reference any variables from the module scope. All data flows through the `args` array (must be JSON-serializable). This is a Chrome MV3 hard requirement.

**CSP blocks inline handlers.** All event listeners must be attached via `addEventListener`. No `onclick=""` or similar attributes in `popup.html`.

**Custom i18n, not `chrome.i18n`.** The EN/VI switcher works at runtime — `chrome.i18n` only reads the browser locale and cannot switch on the fly. All UI strings live in `src/locales/*.json` and are served via i18next with type-safe keys (`TranslationKey = keyof typeof en`).

**Settings mutability.** `loadSettings()` returns a plain object held in `popup.ts`. Tab modules receive it by reference. Toggle and selector `onChange` handlers mutate it in-place and call `saveSetting()`, so all tabs see the updated value without re-fetching storage.

## Storage Backends (`page-storage.ts`)

All five public functions accept `storageType: StorageType` and dispatch internally:

| storageType | Read | Write | Delete | Clear |
|---|---|---|---|------|
| `localStorage` | `localStorage.getItem` | `localStorage.setItem` | `localStorage.removeItem` | `localStorage.clear` |
| `sessionStorage` | same API via `sessionStorage` | same | same | same |
| `cookie` | parse `document.cookie` | `document.cookie = key=val; path=/` | set `expires` to epoch | iterate and expire each |

Cookie access is via `document.cookie` in the injected MAIN-world script — HttpOnly cookies are intentionally inaccessible.

## Data Flow

- `fetchStorageSnapshot(tabId, storageType)` → raw `Record<string, string>`
- `snapshotToExportObject(raw)` → parsed JS values (tries `JSON.parse`, falls back to string) — used for display and export
- `setStorageItem` normalizes valid JSON on write: `JSON.stringify(JSON.parse(value))` — non-JSON stored as-is
- `bulkSetStorage` (import): object values are JSON-stringified, string values stored as-is
