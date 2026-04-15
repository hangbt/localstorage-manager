# Storage Manager

A Chrome extension (Manifest V3) for viewing, adding, editing, importing, and exporting browser storage data on any web
page. Supports **localStorage**, **sessionStorage**, and **Cookies**.

---

## Features

- **List** — Browse all keys and values in the selected storage; copy, edit, or delete individual entries
- **Add / Edit** — Set or update a key-value pair; valid JSON is normalized automatically
- **Import JSON** — Paste a JSON object to bulk-write multiple keys at once
- **Export JSON** — Copy the full storage contents as formatted JSON
- **Storage selector** — Switch between Local storage, Session storage, and Cookies with a single click; the selection
  persists across sessions
- **Auto-copy on export** — Automatically copy JSON to clipboard when the Export tab opens (toggleable)
- **Auto-paste on import** — Automatically fill the Import textarea from clipboard when the tab opens (toggleable)
- **EN / VI language** — Switch UI language at runtime; preference is saved

---

## Development

### Requirements

- Node.js 18+
- [pnpm](https://pnpm.io) 9+ (`npm install -g pnpm`)

### Install

```bash
pnpm install
```

### Commands

| Command             | Description                         |
|---------------------|-------------------------------------|
| `pnpm dev`          | Watch mode — rebuilds on every save |
| `pnpm build`        | Production build to `dist/`         |
| `pnpm typecheck`    | Type-check without building         |
| `pnpm lint`         | Lint `src/` with ESLint             |
| `pnpm lint:fix`     | Auto-fix lint errors                |
| `pnpm format`       | Format `src/` with Prettier         |
| `pnpm format:check` | Check formatting without writing    |

### Load in Chrome

1. Run `pnpm build`
2. Open `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** → select the `dist/` folder
5. Open any `http(s)` page and click the extension icon

For active development, run `pnpm dev` in the background and click **⟳ Reload** in `chrome://extensions` after each
change.

---

## Project Structure

```
src/
  popup.ts               # Entry point: bootstraps tabs, language, storage selector
  types.ts               # Shared TypeScript types (Lang, TabName, StorageType, UserSettings)
  tabs/
    add.ts               # Add / Edit tab logic
    view.ts              # List tab logic
    export.ts            # Export JSON tab logic
    import.ts            # Import JSON tab logic
  components/
    toggle-row.ts        # Reusable toggle switch component
    icon-button.ts       # Reusable icon button component
  utils/
    i18n.ts              # i18next setup, t(), applyI18n(), setCurrentLang()
    page-storage.ts      # Chrome scripting wrappers for localStorage/sessionStorage/cookies
    settings.ts          # loadSettings() / saveSetting() via chrome.storage.local
    ui.ts                # showMessage(), friendlyError(), createIcon()
  locales/
    en.json              # English strings
    vi.json              # Vietnamese strings
popup.html               # Extension popup markup
popup.css                # Styles
```

---

## Architecture Notes

**No closures in injected functions.** Code passed to `chrome.scripting.executeScript` runs in the page's MAIN world and
cannot reference any variables from the extension module. All data flows through the `args` array (JSON-serializable
only).

**Custom i18n, not `chrome.i18n`.** The EN/VI switcher works at runtime — `chrome.i18n` only reads the browser locale
and cannot switch on the fly. All UI strings live in `src/locales/*.json` and are served via i18next.

**Settings mutability.** `loadSettings()` returns a plain object held in `popup.ts`. Each tab module receives it by
reference. Toggle and selector `onChange` handlers mutate the object in-place and call `saveSetting()`, so all tabs
always see the current value without re-fetching storage.

**Cookie access.** Cookies are read and written via `document.cookie` in the injected script, giving access to the same
cookies the page itself can see. HttpOnly cookies are not accessible by design.

---

## Code Quality

- **ESLint** (flat config, `typescript-eslint`) + **Prettier** enforce consistent style
- **Husky** pre-commit hook runs lint-staged (ESLint + Prettier on staged files)
- **Commitlint** enforces [Conventional Commits](https://www.conventionalcommits.org/) on every commit message

---

## Permissions

| Permission                     | Reason                                                                 |
|--------------------------------|------------------------------------------------------------------------|
| `storage`                      | Persist user settings (selected storage type, language, toggle states) |
| `activeTab`                    | Identify the current tab                                               |
| `scripting`                    | Inject functions into the page to read/write storage                   |
| `clipboardRead`                | Auto-paste clipboard content into the Import tab                       |
| `clipboardWrite`               | Auto-copy JSON from the Export tab                                     |
| `host_permissions: <all_urls>` | Allow injection into any http(s) page                                  |
