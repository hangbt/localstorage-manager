/** Supported UI languages */
export type Lang = 'en' | 'vi';

/** Tab names used as element IDs and data-tab values */
export type TabName = 'add' | 'view' | 'import' | 'export';

/** Toast notification variant */
export type ToastType = 'success' | 'error' | 'info';

/** Raw localStorage snapshot: key → raw string value */
export type StorageSnapshot = Record<string, string>;

/** Storage backend the user is currently operating on */
export type StorageType = 'localStorage' | 'sessionStorage' | 'cookie';

/** User-configurable settings persisted in chrome.storage.local */
export interface UserSettings {
  autoCopyOnExport: boolean;
  autoPasteOnImport: boolean;
  storageType: StorageType;
}
