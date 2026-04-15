import { createElement, Copy, Pencil, Trash2 } from 'lucide';
import type { IconNode } from 'lucide';
import type { ToastType } from '../types';
import { t } from './i18n';

const TOAST_ICONS: Record<ToastType, string> = { success: '✓', error: '!', info: 'i' };
const TOAST_DURATION_MS: Record<ToastType, number> = { success: 3200, error: 4500, info: 3200 };

/**
 * Renders a toast notification inside the element with `elementId`.
 * Auto-dismisses after a type-dependent timeout unless `persistent` is true.
 */
export function showMessage(
  elementId: string,
  message: string,
  type: ToastType = 'info',
  persistent = false,
): void {
  const el = document.getElementById(elementId);
  if (!el) return;

  el.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');

  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = TOAST_ICONS[type];

  const text = document.createElement('span');
  text.textContent = message;

  toast.append(icon, text);
  el.appendChild(toast);

  if (!persistent) {
    setTimeout(() => {
      el.innerHTML = '';
    }, TOAST_DURATION_MS[type]);
  }
}

/** Maps known error tokens/patterns to user-friendly i18n messages. */
export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'NO_TAB') return t('errNoTab');
  if (
    msg === 'NO_RESPONSE' ||
    /chrome(-extension)?:\/\//i.test(msg) ||
    /Cannot access/i.test(msg)
  ) {
    return t('errInject');
  }
  return msg;
}

/** Safely escapes text for insertion into `innerHTML` to prevent XSS. */
export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

const ICON_MAP = {
  copy: Copy,
  edit: Pencil,
  trash: Trash2,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICON_MAP;

/**
 * Creates a 16×16 Lucide SVG element for use inside icon buttons.
 * Uses `stroke="currentColor"` so colour is inherited from CSS.
 */
export function createIcon(name: IconName): SVGElement {
  return createElement(ICON_MAP[name], { 'aria-hidden': 'true', width: '16', height: '16' });
}
