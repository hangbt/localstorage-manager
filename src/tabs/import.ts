import { t } from '../utils/i18n';
import {
  getActiveTab,
  fetchStorageSnapshot,
  snapshotToExportObject,
  bulkSetStorage,
} from '../utils/page-storage';
import { showMessage, friendlyError } from '../utils/ui';
import { createToggleRow } from '../components/toggle-row';
import { saveSetting } from '../utils/settings';
import type { UserSettings } from '../types';

export async function fill(settings: UserSettings): Promise<void> {
  const ta = document.getElementById('jsonInput') as HTMLTextAreaElement;

  try {
    const tab = await getActiveTab();
    const raw = await fetchStorageSnapshot(tab.id!, settings.storageType);
    ta.value = JSON.stringify(snapshotToExportObject(raw), null, 2);

    if (settings.autoPasteOnImport) {
      try {
        const text = await navigator.clipboard.readText();
        if (text.trim()) ta.value = text;
      } catch {
        // Clipboard read denied or empty — keep the page's localStorage JSON
      }
    }
  } catch (err) {
    ta.value = '';
    showMessage('importMessage', friendlyError(err), 'error');
  }
}

async function handleImport(settings: UserSettings): Promise<void> {
  const jsonText = (document.getElementById('jsonInput') as HTMLTextAreaElement).value.trim();

  if (!jsonText) {
    showMessage('importMessage', t('jsonEmpty'), 'error');
    return;
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(jsonText) as Record<string, unknown>;
  } catch (err) {
    showMessage('importMessage', t('invalidJson', { error: (err as Error).message }), 'error');
    return;
  }

  try {
    const tab = await getActiveTab();
    const n = await bulkSetStorage(tab.id!, settings.storageType, data);
    showMessage(
      'importMessage',
      n === 1 ? t('importUpdatedOne') : t('importUpdatedN', { n }),
      'success',
    );
    void fill(settings);
  } catch (err) {
    showMessage('importMessage', friendlyError(err), 'error');
  }
}

/** Wires event listeners and inserts the auto-paste toggle into the Import panel. */
export function init(settings: UserSettings): void {
  document.getElementById('importBtn')!.addEventListener('click', () => {
    void handleImport(settings);
  });

  const panel = document.getElementById('import')!;
  const toggle = createToggleRow({
    id: 'toggleAutoPaste',
    labelKey: 'toggleAutoPaste',
    checked: settings.autoPasteOnImport,
    onChange: (checked) => {
      settings.autoPasteOnImport = checked;
      void saveSetting('autoPasteOnImport', checked);
    },
  });
  panel.insertBefore(toggle, panel.firstChild);
}
