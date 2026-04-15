import { t } from '../utils/i18n';
import {
  getActiveTab,
  fetchStorageSnapshot,
  removeStorageItem,
  clearStorage,
} from '../utils/page-storage';
import { showMessage, escapeHtml, friendlyError } from '../utils/ui';
import { makeIconBtn } from '../components/icon-button';
import type { UserSettings } from '../types';

/** Callback set by popup.ts so the view tab can navigate to Add/Edit. */
let switchToAddTab: () => void = () => {};
let settings: UserSettings;

export async function fill(): Promise<void> {
  const listDiv = document.getElementById('storageList')!;

  try {
    const tab = await getActiveTab();
    const raw = await fetchStorageSnapshot(tab.id!, settings.storageType);

    listDiv.innerHTML = '';
    const keys = Object.keys(raw);

    if (keys.length === 0) {
      listDiv.innerHTML = `<div class="empty-state"><strong>${escapeHtml(t('emptyListTitle'))}</strong><br>${escapeHtml(t('emptyListBody'))}</div>`;
      return;
    }

    for (const key of keys) {
      listDiv.appendChild(buildStorageRow(key, raw[key] ?? ''));
    }
  } catch (err) {
    listDiv.innerHTML = `<div class="empty-state"><strong>${escapeHtml(t('readErrorTitle'))}</strong><br>${escapeHtml(friendlyError(err))}</div>`;
    showMessage('viewMessage', friendlyError(err), 'error');
  }
}

function buildStorageRow(key: string, value: string): HTMLDivElement {
  const displayValue = value.length > 50 ? `${value.substring(0, 50)}…` : value;

  const row = document.createElement('div');
  row.className = 'storage-item';

  const left = document.createElement('div');
  const keyEl = document.createElement('div');
  keyEl.className = 'storage-key';
  keyEl.textContent = key;
  const valEl = document.createElement('div');
  valEl.className = 'storage-value';
  valEl.textContent = displayValue;
  left.append(keyEl, valEl);

  const actions = document.createElement('div');
  actions.className = 'storage-actions';

  const copyBtn = makeIconBtn('copy', t('copyAria'), t('copyTitle'), 'btn-secondary');
  copyBtn.addEventListener('click', () => {
    void navigator.clipboard.writeText(value).then(() => {
      showMessage('viewMessage', t('copiedValue'), 'success');
    });
  });

  const editBtn = makeIconBtn('edit', t('editAria'), t('editTitle'), 'btn-ghost');
  editBtn.addEventListener('click', () => {
    (document.getElementById('keyInput') as HTMLInputElement).value = key;
    (document.getElementById('valueInput') as HTMLTextAreaElement).value = value;
    switchToAddTab();
    showMessage('addMessage', t('filledEdit'), 'info');
  });

  const delBtn = makeIconBtn('trash', t('deleteAria', { key }), t('deleteTitle'), 'btn-danger');
  delBtn.addEventListener('click', () => {
    void handleDeleteKey(key);
  });

  actions.append(copyBtn, editBtn, delBtn);
  row.append(left, actions);
  return row;
}

async function handleDeleteKey(key: string): Promise<void> {
  if (!confirm(t('confirmDeleteKey', { key }))) return;

  try {
    const tab = await getActiveTab();
    await removeStorageItem(tab.id!, settings.storageType, key);
    showMessage('viewMessage', t('deletedKey', { key }), 'success');
    void fill();
  } catch (err) {
    showMessage('viewMessage', friendlyError(err), 'error');
  }
}

async function handleClearAll(): Promise<void> {
  if (!confirm(t('confirmClearAll'))) return;

  try {
    const tab = await getActiveTab();
    await clearStorage(tab.id!, settings.storageType);
    showMessage('viewMessage', t('clearedAll'), 'success');
    void fill();
  } catch (err) {
    showMessage('viewMessage', friendlyError(err), 'error');
  }
}

/** Wires all event listeners for the List tab. */
export function init(onSwitchToAdd: () => void, userSettings: UserSettings): void {
  switchToAddTab = onSwitchToAdd;
  settings = userSettings;
  document.getElementById('clearAllBtn')!.addEventListener('click', () => {
    void handleClearAll();
  });
}
