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
    }
  });
});

function showMessage(elementId, message, type = 'info') {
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
  const ms = type === 'error' ? 4500 : 3200;
  setTimeout(() => {
    el.innerHTML = '';
  }, ms);
}

function getCurrentTab(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    callback(tabs[0]);
  });
}

// TAB: Add Key
document.getElementById('addBtn').addEventListener('click', () => {
  const key = document.getElementById('keyInput').value.trim();
  const value = document.getElementById('valueInput').value.trim();

  if (!key) {
    showMessage('addMessage', 'Vui lòng nhập tên key.', 'error');
    return;
  }
  if (!value) {
    showMessage('addMessage', 'Vui lòng nhập giá trị cho key.', 'error');
    return;
  }

  getCurrentTab((tab) => {
    chrome.tabs.executeScript(tab.id, {
      func: (k, v) => {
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
      args: [key, value]
    }, (result) => {
      if (result && result[0]) {
        if (result[0].success) {
          showMessage('addMessage', `Đã lưu key "${key}" vào localStorage của trang này.`, 'success');
          document.getElementById('keyInput').value = '';
          document.getElementById('valueInput').value = '';
        } else {
          showMessage('addMessage', `Không thể lưu: ${result[0].error}`, 'error');
        }
      }
    });
  });
});

document.getElementById('clearAddBtn').addEventListener('click', () => {
  document.getElementById('keyInput').value = '';
  document.getElementById('valueInput').value = '';
});

// TAB: View All
function loadStorageList() {
  getCurrentTab((tab) => {
    chrome.tabs.executeScript(tab.id, {
      func: () => {
        const items = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          items[key] = localStorage.getItem(key);
        }
        return items;
      }
    }, (result) => {
      if (result && result[0]) {
        const items = result[0];
        const listDiv = document.getElementById('storageList');

        if (Object.keys(items).length === 0) {
          listDiv.innerHTML =
            '<div class="empty-state"><strong>Chưa có mục nào</strong><br>localStorage của trang này đang trống.</div>';
          return;
        }

        let html = '';
        for (const [key, value] of Object.entries(items)) {
          const displayValue = value.length > 50 ? value.substring(0, 50) + '…' : value;
          html += `
            <div class="storage-item">
              <div>
                <div class="storage-key">${escapeHtml(key)}</div>
                <div class="storage-value">${escapeHtml(displayValue)}</div>
              </div>
              <div class="storage-actions">
                <button type="button" class="action btn-secondary" onclick="copyValue('${escapeAttr(value)}')">Sao chép</button>
                <button type="button" class="action btn-danger" onclick="deleteKey('${escapeAttr(key)}')">Xóa</button>
              </div>
            </div>
          `;
        }
        listDiv.innerHTML = html;
      }
    });
  });
}

function deleteKey(key) {
  if (!confirm(`Xóa key "${key}" khỏi localStorage của trang này?`)) return;

  getCurrentTab((tab) => {
    chrome.tabs.executeScript(tab.id, {
      func: (k) => {
        localStorage.removeItem(k);
        return { success: true };
      },
      args: [key]
    }, () => {
      showMessage('viewMessage', `Đã xóa key "${key}".`, 'success');
      loadStorageList();
    });
  });
}

function copyValue(value) {
  navigator.clipboard.writeText(value).then(() => {
    showMessage('viewMessage', 'Đã sao chép giá trị vào clipboard.', 'success');
  });
}

document.getElementById('clearAllBtn').addEventListener('click', () => {
  if (!confirm('Xóa toàn bộ localStorage của trang này? Thao tác này không thể hoàn tác.')) return;

  getCurrentTab((tab) => {
    chrome.tabs.executeScript(tab.id, {
      func: () => {
        localStorage.clear();
        return { success: true };
      }
    }, () => {
      showMessage('viewMessage', 'Đã xóa toàn bộ mục trong localStorage.', 'success');
      loadStorageList();
    });
  });
});

// TAB: Import JSON
document.getElementById('importBtn').addEventListener('click', () => {
  const jsonText = document.getElementById('jsonInput').value.trim();

  if (!jsonText) {
    showMessage('importMessage', 'Vui lòng dán nội dung JSON vào ô bên trên.', 'error');
    return;
  }

  try {
    const data = JSON.parse(jsonText);

    getCurrentTab((tab) => {
      chrome.tabs.executeScript(tab.id, {
        func: (jsonData) => {
          try {
            for (const [key, value] of Object.entries(jsonData)) {
              localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
            }
            return { success: true, count: Object.keys(jsonData).length };
          } catch (e) {
            return { success: false, error: e.message };
          }
        },
        args: [data]
      }, (result) => {
        if (result && result[0]) {
          if (result[0].success) {
            const n = result[0].count;
            showMessage(
              'importMessage',
              n === 1
                ? 'Đã nhập 1 key vào localStorage.'
                : `Đã nhập ${n} key vào localStorage.`,
              'success'
            );
            document.getElementById('jsonInput').value = '';
            loadStorageList();
          } else {
            showMessage('importMessage', `Không thể nhập: ${result[0].error}`, 'error');
          }
        }
      });
    });
  } catch (e) {
    showMessage('importMessage', `JSON không hợp lệ: ${e.message}`, 'error');
  }
});

document.getElementById('clearImportBtn').addEventListener('click', () => {
  document.getElementById('jsonInput').value = '';
});

// TAB: Export JSON
document.getElementById('loadBtn').addEventListener('click', () => {
  getCurrentTab((tab) => {
    chrome.tabs.executeScript(tab.id, {
      func: () => {
        const items = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          try {
            items[key] = JSON.parse(localStorage.getItem(key));
          } catch {
            items[key] = localStorage.getItem(key);
          }
        }
        return items;
      }
    }, (result) => {
      if (result && result[0]) {
        const json = JSON.stringify(result[0], null, 2);
        document.getElementById('jsonOutput').value = json;
        const keys = Object.keys(result[0]);
        showMessage(
          'exportMessage',
          keys.length === 0
            ? 'Đã tải: localStorage đang trống.'
            : `Đã tải ${keys.length} key — có thể sao chép bên dưới.`,
          'success'
        );
      }
    });
  });
});

document.getElementById('copyBtn').addEventListener('click', () => {
  const json = document.getElementById('jsonOutput').value;
  if (!json) {
    showMessage('exportMessage', 'Chưa có dữ liệu. Hãy bấm "Tải dữ liệu" trước khi sao chép.', 'error');
    return;
  }
  navigator.clipboard.writeText(json).then(() => {
    showMessage('exportMessage', 'Đã sao chép JSON vào clipboard.', 'success');
  });
});

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function escapeAttr(text) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}
