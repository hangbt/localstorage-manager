import type { UserSettings } from '../types';

const DEFAULTS: UserSettings = {
  autoCopyOnExport: false,
  autoPasteOnImport: false,
  storageType: 'localStorage',
};

/** Loads user settings from chrome.storage.local, filling missing keys with defaults. */
export async function loadSettings(): Promise<UserSettings> {
  const r = await chrome.storage.local.get(Object.keys(DEFAULTS));
  return { ...DEFAULTS, ...r } as UserSettings;
}

/** Persists a single setting key to chrome.storage.local. */
export async function saveSetting<K extends keyof UserSettings>(
  key: K,
  value: UserSettings[K],
): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}
