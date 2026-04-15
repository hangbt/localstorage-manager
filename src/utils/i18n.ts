import i18next from 'i18next';
import en from '../locales/en.json';
import vi from '../locales/vi.json';
import type { Lang } from '../types';

// ── Initialize with inline resources (synchronous — t() usable immediately) ───
void i18next.init({
  lng: 'en',
  fallbackLng: 'en',
  resources: {
    en: { translation: en },
    vi: { translation: vi },
  },
});

// ── Public API ────────────────────────────────────────────────────────────────

export type TranslationKey = keyof typeof en;

/** Type-safe translation function backed by i18next. */
export const t = i18next.t.bind(i18next);

/** Switches the active language. Returns a Promise that resolves when ready. */
export async function setCurrentLang(lang: Lang): Promise<void> {
  await i18next.changeLanguage(lang);
}

/** Applies the current language to all `data-i18n*` elements in the document. */
export function applyI18n(): void {
  document.documentElement.lang = i18next.language;

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = i18next.t(el.dataset['i18n'] as TranslationKey);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    (el as HTMLInputElement).placeholder = i18next.t(
      el.dataset['i18nPlaceholder'] as TranslationKey,
    );
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    el.title = i18next.t(el.dataset['i18nTitle'] as TranslationKey);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', i18next.t(el.dataset['i18nAria'] as TranslationKey));
  });

  const viBtn = document.getElementById('langVi');
  const enBtn = document.getElementById('langEn');
  if (viBtn && enBtn) {
    viBtn.classList.toggle('active', i18next.language === 'vi');
    enBtn.classList.toggle('active', i18next.language === 'en');
    viBtn.setAttribute('aria-pressed', String(i18next.language === 'vi'));
    enBtn.setAttribute('aria-pressed', String(i18next.language === 'en'));
  }
}
