import { createIcon } from '../utils/ui';
import type { IconName } from '../utils/ui';

/**
 * Creates a square icon button with aria label and title.
 * `variant` maps to a CSS class (e.g. 'btn-secondary', 'btn-ghost', 'btn-danger').
 */
export function makeIconBtn(
  icon: IconName,
  ariaLabel: string,
  title: string,
  variant: string,
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `action icon-btn ${variant}`;
  btn.setAttribute('aria-label', ariaLabel);
  btn.title = title;
  btn.appendChild(createIcon(icon));
  return btn;
}
