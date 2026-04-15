import { t } from '../utils/i18n';
import type { TranslationKey } from '../utils/i18n';

export interface ToggleRowOptions {
  id: string;
  labelKey: TranslationKey;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * Creates a labelled toggle switch row and wires its change listener.
 * Insert the returned element into the target panel at init time.
 */
export function createToggleRow(opts: ToggleRowOptions): HTMLElement {
  const row = document.createElement('label');
  row.className = 'toggle-row';
  row.htmlFor = opts.id;

  const label = document.createElement('span');
  label.className = 'toggle-label';
  label.dataset['i18n'] = opts.labelKey;
  label.textContent = t(opts.labelKey);

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = opts.id;
  input.setAttribute('role', 'switch');
  input.checked = opts.checked;
  input.addEventListener('change', () => opts.onChange(input.checked));

  const track = document.createElement('span');
  track.className = 'toggle-track';
  const thumb = document.createElement('span');
  thumb.className = 'toggle-thumb';
  track.appendChild(thumb);

  row.append(label, input, track);
  return row;
}
