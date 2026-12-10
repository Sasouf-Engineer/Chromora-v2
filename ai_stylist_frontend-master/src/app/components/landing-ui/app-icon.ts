import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LANDING_ICONS } from './icons';

/**
 * Tiny Lucide-style icon renderer for the landing page.
 * Size and color come from the host element (Tailwind `w-4 h-4 text-...` classes),
 * the SVG fills the host and uses currentColor.
 */
@Component({
  selector: 'app-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
                  [innerHTML]="markup()"></svg>`,
  host: { style: 'display:inline-flex;flex-shrink:0;' },
  styles: [`app-icon > svg { width: 100%; height: 100%; }`],
})
export class AppIcon {
  name = input.required<string>();
  private sanitizer = inject(DomSanitizer);
  // Static, build-time constants (see icons.ts) — safe to trust.
  markup = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(LANDING_ICONS[this.name()] ?? ''));
}
