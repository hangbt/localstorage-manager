// Manifest V3: dùng chrome.scripting.executeScript (chrome.tabs.executeScript đã bị gỡ)

import { STRINGS } from './strings.js';

let lang = 'en';

function t(key, params) {
  let s = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    });
  }
  return s;
}

function applyI18n() {
  document.documentElement.lang = lang === 'vi' ? 'vi' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
  const viBtn = document.getElementById('langVi');
  const enBtn = document.getElementById('langEn');
  if (viBtn && enBtn) {
    viBtn.classList.toggle('active', lang === 'vi');
    enBtn.classList.toggle('active', lang === 'en');
    viBtn.setAttribute('aria-pressed', String(lang === 'vi'));
    enBtn.setAttribute('aria-pressed', String(lang === 'en'));
  }
}

function setLang(next) {
  if (next !== 'vi' && next !== 'en') return;
  lang = next;
  chrome.storage.local.set({ uiLang: lang });
  applyI18n();
  const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
  if (activeTab === 'view') loadStorageList();
}

document.getElementById('langVi').addEventListener('click', () => setLang('vi'));
document.getElementById('langEn').addEventListener('click', () => setLang('en'));
applyI18n();

chrome.storage.local.get(['uiLang'], (r) => {
  if (r.uiLang === 'en' || r.uiLang === 'vi') {
    lang = r.uiLang;
    applyI18n();
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'view') loadStorageList();
  }
});

function getCurrentTab(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    callback(tabs[0]);
  });
}

/**
 * Chạy hàm trong ngữ cảnh trang (world: MAIN) để truy cập localStorage của trang đó.
 * @param {number} tabId
 * @param {function} func — không closure biến ngoài; chỉ dùng args
 * @param {any[]} args — phải JSON-serialize được
 * @param {(payload: { result?: any, error?: string }) => void} onDone
 */
function runInPage(tabId, func, args, onDone) {
  chrome.scripting.executeScript(
    {
      target: { tabId },
      func,
      args: args || []
    },
    (results) => {
      if (chrome.runtime.lastError) {
        onDone({ error: chrome.runtime.lastError.message });
        return;
      }
      if (!results || !results.length) {
        onDone({ error: t('errNoResponse') });
        return;
      }
      const first = results[0];
      if (first.error) {
        onDone({ error: String(first.error) });
        return;
      }
      onDone({ result: first.result });
    }
  );
}

function switchToTab(tabName) {
  const btn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
  if (btn) btn.click();
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;

    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(tabName).classList.add('active');

    if (tabName === 'view') {
      loadStorageList();
    } else if (tabName === 'export') {
      fillExportPanel();
    } else if (tabName === 'import') {
      fillImportPanel();
    }
  });
});

function showMessage(elementId, message, type = 'info', options = {}) {
  const persistent = options.persistent === true;
  const el = document.getElementById(elementId);
  el.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');
  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(icon);
  toast.appendChild(text);
  el.appendChild(toast);
  if (persistent) return;
  const ms = type === 'error' ? 4500 : 3200;
  setTimeout(() => {
    el.innerHTML = '';
  }, ms);
}

function tabScriptErrorMessage(err) {
  const msg = err || '';
  if (/chrome(-extension)?:\/\//i.test(msg) || /Cannot access/i.test(msg)) {
    return t('errInject');
  }
  return msg;
}

// TAB: Add Key
document.getElementById('addBtn').addEventListener('click', () => {
  const key = document.getElementById('keyInput').value.trim();
  const value = document.getElementById('valueInput').value.trim();

  if (!key) {
    showMessage('addMessage', t('enterKeyName'), 'error');
    return;
  }
  if (!value) {
    showMessage('addMessage', t('enterValue'), 'error');
    return;
  }

  getCurrentTab((tab) => {
    if (!tab?.id) {
      showMessage('addMessage', t('errNoTab'), 'error');
      return;
    }
    runInPage(
      tab.id,
      (k, v) => {
        try {
          try {
            const parsed = JSON.parse(v);
            localStorage.setItem(k, JSON.stringify(parsed));
          } catch {
            localStorage.setItem(k, v);
          }
          return { success: true, key: k };
        } catch (e) {
          return { success: false, error: e.message };
        }
      },
      [key, value],
      ({ result, error }) => {
        if (error) {
          showMessage('addMessage', tabScriptErrorMessage(error), 'error');
          return;
        }
        if (result?.success) {
          showMessage('addMessage', t('savedKey', { key }), 'success');
          document.getElementById('keyInput').value = '';
          document.getElementById('valueInput').value = '';
        } else {
          showMessage(
            'addMessage',
            result?.error ? t('saveFailedWith', { error: result.error }) : t('saveFailedUnknown'),
            'error'
          );
        }
      }
    );
  });
});

document.getElementById('clearAddBtn').addEventListener('click', () => {
  document.getElementById('keyInput').value = '';
  document.getElementById('valueInput').value = '';
});

function fetchLocalStorageRaw(tabId, onDone) {
  runInPage(
    tabId,
    () => {
      const items = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        items[key] = localStorage.getItem(key);
      }
      return items;
    },
    [],
    onDone
  );
}

/** Chuỗi từ localStorage → giá trị đã parse (nếu là JSON hợp lệ) để hiển thị trong JSON */
function rawToExportObject(raw) {
  const items = {};
  for (const [k, v] of Object.entries(raw || {})) {
    try {
      items[k] = JSON.parse(v);
    } catch {
      items[k] = v;
    }
  }
  return items;
}

function fillExportPanel() {
  getCurrentTab((tab) => {
    if (!tab?.id) {
      showMessage('exportMessage', t('errNoTab'), 'error');
      return;
    }
    const ta = document.getElementById('jsonOutput');
    fetchLocalStorageRaw(tab.id, ({ result, error }) => {
      if (error) {
        ta.value = '';
        showMessage('exportMessage', tabScriptErrorMessage(error), 'error');
        return;
      }
      const obj = rawToExportObject(result);
      ta.value = JSON.stringify(obj, null, 2);
      document.getElementById('exportMessage').innerHTML = '';
    });
  });
}

function fillImportPanel() {
  getCurrentTab((tab) => {
    if (!tab?.id) {
      showMessage('importMessage', t('errNoTab'), 'error');
      return;
    }
    const ta = document.getElementById('jsonInput');
    fetchLocalStorageRaw(tab.id, ({ result, error }) => {
      if (error) {
        ta.value = '';
        showMessage('importMessage', tabScriptErrorMessage(error), 'error');
        return;
      }
      const obj = rawToExportObject(result);
      ta.value = JSON.stringify(obj, null, 2);
    });
  });
}

/** Icon SVG tĩnh cho nút trong danh sách (Lucide-style) */
const LIST_ICONS = {
  copy: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  edit: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>`,
  trash: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>`
};

// TAB: View All — không dùng onclick inline (CSP extension chặn)
function loadStorageList() {
  getCurrentTab((tab) => {
    if (!tab?.id) {
      showMessage('viewMessage', t('errNoTab'), 'error');
      return;
    }
    fetchLocalStorageRaw(tab.id, ({ result, error }) => {
      const listDiv = document.getElementById('storageList');
      listDiv.innerHTML = '';
      if (error) {
        listDiv.innerHTML = `<div class="empty-state"><strong>${escapeHtml(t('readErrorTitle'))}</strong><br>${escapeHtml(tabScriptErrorMessage(error))}</div>`;
        showMessage('viewMessage', tabScriptErrorMessage(error), 'error');
        return;
      }
      const items = result || {};
      const keys = Object.keys(items);
      if (keys.length === 0) {
        listDiv.innerHTML = `<div class="empty-state"><strong>${escapeHtml(t('emptyListTitle'))}</strong><br>${escapeHtml(t('emptyListBody'))}</div>`;
        return;
      }

      for (const key of keys) {
        const value = items[key];
        const displayValue = value.length > 50 ? value.substring(0, 50) + '…' : value;

        const row = document.createElement('div');
        row.className = 'storage-item';

        const left = document.createElement('div');
        const keyEl = document.createElement('div');
        keyEl.className = 'storage-key';
        keyEl.textContent = key;
        const valEl = document.createElement('div');
        valEl.className = 'storage-value';
        valEl.textContent = displayValue;
        left.appendChild(keyEl);
        left.appendChild(valEl);

        const actions = document.createElement('div');
        actions.className = 'storage-actions';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'action icon-btn btn-secondary';
        copyBtn.setAttribute('aria-label', t('copyAria'));
        copyBtn.title = t('copyTitle');
        copyBtn.innerHTML = LIST_ICONS.copy;
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(value).then(() => {
            showMessage('viewMessage', t('copiedValue'), 'success');
          });
        });

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'action icon-btn btn-ghost';
        editBtn.setAttribute('aria-label', t('editAria'));
        editBtn.title = t('editTitle');
        editBtn.innerHTML = LIST_ICONS.edit;
        editBtn.addEventListener('click', () => {
          document.getElementById('keyInput').value = key;
          document.getElementById('valueInput').value = value;
          switchToTab('add');
          showMessage('addMessage', t('filledEdit'), 'info');
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'action icon-btn btn-danger';
        delBtn.setAttribute('aria-label', t('deleteAria', { key }));
        delBtn.title = t('deleteTitle');
        delBtn.innerHTML = LIST_ICONS.trash;
        delBtn.addEventListener('click', () => {
          deleteKey(key);
        });

        actions.appendChild(copyBtn);
        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        row.appendChild(left);
        row.appendChild(actions);
        listDiv.appendChild(row);
      }
    });
  });
}

function deleteKey(key) {
  if (!confirm(t('confirmDeleteKey', { key }))) return;

  getCurrentTab((tab) => {
    if (!tab?.id) return;
    runInPage(
      tab.id,
      (k) => {
        localStorage.removeItem(k);
        return { success: true };
      },
      [key],
      ({ error }) => {
        if (error) {
          showMessage('viewMessage', tabScriptErrorMessage(error), 'error');
          return;
        }
        showMessage('viewMessage', t('deletedKey', { key }), 'success');
        loadStorageList();
      }
    );
  });
}

document.getElementById('clearAllBtn').addEventListener('click', () => {
  if (!confirm(t('confirmClearAll'))) return;

  getCurrentTab((tab) => {
    if (!tab?.id) return;
    runInPage(
      tab.id,
      () => {
        localStorage.clear();
        return { success: true };
      },
      [],
      ({ error }) => {
        if (error) {
          showMessage('viewMessage', tabScriptErrorMessage(error), 'error');
          return;
        }
        showMessage('viewMessage', t('clearedAll'), 'success');
        loadStorageList();
      }
    );
  });
});

// TAB: Import JSON
document.getElementById('importBtn').addEventListener('click', () => {
  const jsonText = document.getElementById('jsonInput').value.trim();

  if (!jsonText) {
    showMessage('importMessage', t('jsonEmpty'), 'error');
    return;
  }

  try {
    const data = JSON.parse(jsonText);

    getCurrentTab((tab) => {
      if (!tab?.id) {
        showMessage('importMessage', t('errNoTab'), 'error');
        return;
      }
      runInPage(
        tab.id,
        (jsonData) => {
          try {
            for (const [key, value] of Object.entries(jsonData)) {
              localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
            }
            return { success: true, count: Object.keys(jsonData).length };
          } catch (e) {
            return { success: false, error: e.message };
          }
        },
        [data],
        ({ result, error }) => {
          if (error) {
            showMessage('importMessage', tabScriptErrorMessage(error), 'error');
            return;
          }
          if (result?.success) {
            const n = result.count;
            showMessage(
              'importMessage',
              n === 1 ? t('importUpdatedOne') : t('importUpdatedN', { n }),
              'success'
            );
            fillImportPanel();
            loadStorageList();
          } else {
            showMessage(
              'importMessage',
              result?.error ? t('importFailedWith', { error: result.error }) : t('importFailedUnknown'),
              'error'
            );
          }
        }
      );
    });
  } catch (e) {
    showMessage('importMessage', t('invalidJson', { error: e.message }), 'error');
  }
});

// TAB: Export JSON — dữ liệu được fill khi chọn tab (fillExportPanel)
document.getElementById('copyBtn').addEventListener('click', () => {
  const json = document.getElementById('jsonOutput').value;
  if (!json.trim()) {
    showMessage('exportMessage', t('exportNoJson'), 'error');
    return;
  }
  navigator.clipboard.writeText(json).then(() => {
    showMessage('exportMessage', t('copiedJson'), 'success');
  });
});

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
