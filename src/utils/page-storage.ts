import type { StorageSnapshot, StorageType } from '../types';

/**
 * Executes `func` in the page's MAIN world so it can access the page's own storage.
 *
 * IMPORTANT: `func` must not close over variables from this module.
 * All external data must be passed through `args` (must be JSON-serializable).
 */
// any[] is intentional: chrome.scripting requires serializable args with no known shape
async function runInPage<T>(
  tabId: number,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  func: (...args: any[]) => T,
  args: unknown[],
): Promise<T> {
  const results = await chrome.scripting.executeScript({ target: { tabId }, func, args });
  if (chrome.runtime.lastError) throw new Error(chrome.runtime.lastError.message);
  const first = results[0];
  if (!first) throw new Error('NO_RESPONSE');
  return first.result as T;
}

/**
 * Returns the currently active tab.
 * Throws with the message `'NO_TAB'` if no active tab is found.
 */
export async function getActiveTab(): Promise<chrome.tabs.Tab> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab?.id) throw new Error('NO_TAB');
  return tab;
}

/** Reads all entries from the given storage backend as raw strings. */
export async function fetchStorageSnapshot(
  tabId: number,
  storageType: StorageType,
): Promise<StorageSnapshot> {
  return runInPage(
    tabId,
    (sType: string) => {
      if (sType === 'cookie') {
        if (!document.cookie) return {};
        const items: Record<string, string> = {};
        for (const part of document.cookie.split('; ')) {
          const idx = part.indexOf('=');
          if (idx < 0) continue;
          try {
            items[decodeURIComponent(part.slice(0, idx))] = decodeURIComponent(part.slice(idx + 1));
          } catch {
            // skip malformed cookie
          }
        }
        return items;
      }
      const store = sType === 'sessionStorage' ? sessionStorage : localStorage;
      const items: Record<string, string> = {};
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i)!;
        items[k] = store.getItem(k)!;
      }
      return items;
    },
    [storageType],
  );
}

/**
 * Sets a single key in the given storage backend. If `value` is valid JSON it
 * is stored normalized (`JSON.stringify(JSON.parse(value))`); otherwise stored as-is.
 */
export async function setStorageItem(
  tabId: number,
  storageType: StorageType,
  key: string,
  value: string,
): Promise<void> {
  await runInPage(
    tabId,
    (sType: string, k: string, v: string) => {
      let stored: string;
      try {
        stored = JSON.stringify(JSON.parse(v));
      } catch {
        stored = v;
      }
      if (sType === 'cookie') {
        document.cookie = `${encodeURIComponent(k)}=${encodeURIComponent(stored)}; path=/`;
        return;
      }
      const store = sType === 'sessionStorage' ? sessionStorage : localStorage;
      store.setItem(k, stored);
    },
    [storageType, key, value],
  );
}

/** Removes a single key from the given storage backend. */
export async function removeStorageItem(
  tabId: number,
  storageType: StorageType,
  key: string,
): Promise<void> {
  await runInPage(
    tabId,
    (sType: string, k: string) => {
      if (sType === 'cookie') {
        document.cookie = `${encodeURIComponent(k)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        return;
      }
      const store = sType === 'sessionStorage' ? sessionStorage : localStorage;
      store.removeItem(k);
    },
    [storageType, key],
  );
}

/** Clears all entries in the given storage backend. */
export async function clearStorage(tabId: number, storageType: StorageType): Promise<void> {
  await runInPage(
    tabId,
    (sType: string) => {
      if (sType === 'cookie') {
        for (const part of document.cookie.split('; ')) {
          const k = part.split('=')[0];
          if (k) document.cookie = `${k}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        }
        return;
      }
      const store = sType === 'sessionStorage' ? sessionStorage : localStorage;
      store.clear();
    },
    [storageType],
  );
}

/**
 * Merges `data` into the given storage backend. Object values are JSON-stringified;
 * string values are stored as-is. Returns the number of keys written.
 */
export async function bulkSetStorage(
  tabId: number,
  storageType: StorageType,
  data: Record<string, unknown>,
): Promise<number> {
  const result = await runInPage<{ count: number }>(
    tabId,
    (sType: string, jsonData: Record<string, unknown>) => {
      if (sType === 'cookie') {
        for (const [k, v] of Object.entries(jsonData)) {
          const val = typeof v === 'string' ? v : JSON.stringify(v);
          document.cookie = `${encodeURIComponent(k)}=${encodeURIComponent(val)}; path=/`;
        }
        return { count: Object.keys(jsonData).length };
      }
      const store = sType === 'sessionStorage' ? sessionStorage : localStorage;
      for (const [k, v] of Object.entries(jsonData)) {
        store.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      }
      return { count: Object.keys(jsonData).length };
    },
    [storageType, data],
  );
  return result.count;
}

/**
 * Converts a raw storage snapshot to a display/export object.
 * Valid JSON strings are parsed into their JS values; others remain as strings.
 */
export function snapshotToExportObject(raw: StorageSnapshot): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(raw).map(([k, v]) => {
      try {
        return [k, JSON.parse(v)];
      } catch {
        return [k, v];
      }
    }),
  );
}
