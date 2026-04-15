import { t } from '../utils/i18n';
import { getActiveTab, fetchStorageSnapshot, snapshotToExportObject } from '../utils/page-storage';
import { showMessage, friendlyError } from '../utils/ui';
import { createToggleRow } from '../components/toggle-row';
import { saveSetting } from '../utils/settings';
import type { UserSettings } from '../types';

export async function fill(settings: UserSettings): Promise<void> {
  const ta = document.getElementById('jsonOutput') as HTMLTextAreaElement;

  try {
    const tab = await getActiveTab();
    const raw = await fetchStorageSnapshot(tab.id!, settings.storageType);
    ta.value = JSON.stringify(snapshotToExportObject(raw), null, 2);
    document.getElementById('exportMessage')!.innerHTML = '';

    if (settings.autoCopyOnExport && ta.value.trim()) {
      await navigator.clipboard.writeText(ta.value);
      showMessage('exportMessage', t('copiedJson'), 'success');
    }
  } catch (err) {
    ta.value = '';
    showMessage('exportMessage', friendlyError(err), 'error');
  }
}

async function handleCopy(): Promise<void> {
  const json = (document.getElementById('jsonOutput') as HTMLTextAreaElement).value;
  if (!json.trim()) {
    showMessage('exportMessage', t('exportNoJson'), 'error');
    return;
  }
  await navigator.clipboard.writeText(json);
  showMessage('exportMessage', t('copiedJson'), 'success');
}

/** Wires event listeners and inserts the auto-copy toggle into the Export panel. */
export function init(settings: UserSettings): void {
  document.getElementById('copyBtn')!.addEventListener('click', () => {
    void handleCopy();
  });

  const panel = document.getElementById('export')!;
  const toggle = createToggleRow({
    id: 'toggleAutoCopy',
    labelKey: 'toggleAutoCopy',
    checked: settings.autoCopyOnExport,
    onChange: (checked) => {
      settings.autoCopyOnExport = checked;
      void saveSetting('autoCopyOnExport', checked);
    },
  });
  panel.insertBefore(toggle, panel.firstChild);
}
