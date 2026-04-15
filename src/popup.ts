import { createElement, Database } from 'lucide';
import { applyI18n, setCurrentLang } from './utils/i18n';
import { loadSettings, saveSetting } from './utils/settings';
import * as tabAdd from './tabs/add';
import * as tabView from './tabs/view';
import * as tabExport from './tabs/export';
import * as tabImport from './tabs/import';
import type { Lang, TabName, StorageType } from './types';

// ── Bootstrap ─────────────────────────────────────────────────────────────────

applyI18n();

const logoEl = document.querySelector<HTMLElement>('.logo');
if (logoEl) logoEl.appendChild(createElement(Database, { width: '24', height: '24' }));

const settings = await loadSettings();

// Set the initial storage selector state
const initialRadio = document.querySelector<HTMLInputElement>(
  `input[name="storageType"][value="${settings.storageType}"]`,
);
if (initialRadio) initialRadio.checked = true;

// Init each tab (wires its own event listeners, inserts toggle UI where needed)
tabAdd.init(settings);
tabView.init(() => switchToTab('add'), settings);
tabExport.init(settings);
tabImport.init(settings);

// Load the default active tab
void tabImport.fill(settings);

// ── Storage selector ──────────────────────────────────────────────────────────

document.querySelectorAll<HTMLInputElement>('input[name="storageType"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    if (!radio.checked) return;
    settings.storageType = radio.value as StorageType;
    void saveSetting('storageType', settings.storageType);
    const active = getActiveTabName();
    if (active === 'view') void tabView.fill();
    else if (active === 'export') void tabExport.fill(settings);
    else if (active === 'import') void tabImport.fill(settings);
  });
});

// ── Language ──────────────────────────────────────────────────────────────────

void chrome.storage.local.get(['uiLang']).then(async (r) => {
  const saved = r['uiLang'] as Lang | undefined;
  if (saved === 'en' || saved === 'vi') {
    await setCurrentLang(saved);
    applyI18n();
    if (getActiveTabName() === 'view') void tabView.fill();
  }
});

document.getElementById('langVi')!.addEventListener('click', () => {
  void switchLang('vi');
});
document.getElementById('langEn')!.addEventListener('click', () => {
  void switchLang('en');
});

async function switchLang(next: Lang): Promise<void> {
  await setCurrentLang(next);
  void chrome.storage.local.set({ uiLang: next });
  applyI18n();
  if (getActiveTabName() === 'view') void tabView.fill();
}

// ── Tab switching ─────────────────────────────────────────────────────────────

function getActiveTabName(): TabName | null {
  return (
    ((document.querySelector('.tab-btn.active') as HTMLElement | null)?.dataset[
      'tab'
    ] as TabName) ?? null
  );
}

function switchToTab(tabName: TabName): void {
  document.querySelector<HTMLElement>(`.tab-btn[data-tab="${tabName}"]`)?.click();
}

document.querySelectorAll<HTMLElement>('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset['tab'] as TabName;

    document.querySelectorAll<HTMLElement>('.tab-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll<HTMLElement>('.panel').forEach((p) => p.classList.remove('active'));

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(tabName)?.classList.add('active');

    if (tabName === 'view') void tabView.fill();
    else if (tabName === 'export') void tabExport.fill(settings);
    else if (tabName === 'import') void tabImport.fill(settings);
  });
});
