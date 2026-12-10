import type { Language } from '../../services/language.service';

/** Pick the string for the active language: tx(lang, 'English', 'Français', 'العربية'). */
export function tx(lang: Language, en: string, fr: string, ar: string): string {
  return lang === 'ar' ? ar : lang === 'fr' ? fr : en;
}

/** Same, for a { en, fr, ar } dictionary. */
export type Tri<T> = { en: T; fr: T; ar: T };
export function pick<T>(lang: Language, dict: Tri<T>): T {
  return dict[lang] ?? dict.en;
}
