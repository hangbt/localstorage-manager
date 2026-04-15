import { t } from '../utils/i18n';
import { getActiveTab, setStorageItem } from '../utils/page-storage';
import { showMessage, friendlyError } from '../utils/ui';
import type { UserSettings } from '../types';

let settings: UserSettings;

async function handleSave(): Promise<void> {
  const key = (document.getElementById('keyInput') as HTMLInputElement).value.trim();
  const value = (document.getElementById('valueInput') as HTMLTextAreaElement).value.trim();

  if (!key) {
    showMessage('addMessage', t('enterKeyName'), 'error');
    return;
  }
  if (!value) {
    showMessage('addMessage', t('enterValue'), 'error');
    return;
  }

  try {
    const tab = await getActiveTab();
    await setStorageItem(tab.id!, settings.storageType, key, value);
    showMessage('addMessage', t('savedKey', { key }), 'success');
    (document.getElementById('keyInput') as HTMLInputElement).value = '';
    (document.getElementById('valueInput') as HTMLTextAreaElement).value = '';
  } catch (err) {
    showMessage('addMessage', friendlyError(err), 'error');
  }
}

/** Wires all event listeners for the Add / Edit tab. */
export function init(userSettings: UserSettings): void {
  settings = userSettings;
  document.getElementById('addBtn')!.addEventListener('click', () => {
    void handleSave();
  });
  document.getElementById('clearAddBtn')!.addEventListener('click', () => {
    (document.getElementById('keyInput') as HTMLInputElement).value = '';
    (document.getElementById('valueInput') as HTMLTextAreaElement).value = '';
  });
}
