import { Injectable, signal } from '@angular/core';

export type LandingTheme = 'dark' | 'light';
export type LandingCurrency = 'TND' | 'USD' | 'EUR';

/**
 * Landing-page-only preferences (theme + pricing currency).
 * Language is NOT here: it lives in the app-wide LanguageService so the choice
 * carries into the logged-in app.
 * Theme intentionally resets to dark on every visit (same behaviour as the v0.3 design).
 */
@Injectable({ providedIn: 'root' })
export class LandingPrefsService {
  theme = signal<LandingTheme>('dark');
  currency = signal<LandingCurrency>('TND');

  setTheme(t: LandingTheme) { this.theme.set(t); }
  setCurrency(c: LandingCurrency) { this.currency.set(c); }
}
