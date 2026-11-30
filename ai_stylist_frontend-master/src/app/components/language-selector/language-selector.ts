import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LanguageService, LANGUAGES, Language } from '../../services/language.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lang-selector" (click)="toggleOpen($event)">
      <span class="lang-flag">{{current.flag}}</span>
      <span class="lang-code">{{current.code.toUpperCase()}}</span>
      <span class="lang-caret" [class.open]="isOpen">▾</span>

      @if (isOpen) {
        <div class="lang-dropdown" (click)="$event.stopPropagation()">
          @for (lang of languages; track lang.code) {
            <button class="lang-option" [class.active]="lang.code === current.code"
                    (click)="select(lang.code)">
              <span class="lang-opt-flag">{{lang.flag}}</span>
              <div class="lang-opt-info">
                <span class="lang-opt-label">{{lang.label}}</span>
                <span class="lang-opt-currency">{{lang.currencySymbol}} {{lang.currency}}</span>
              </div>
              @if (lang.code === current.code) {
                <span class="lang-check">✓</span>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .lang-selector {
      position: relative;
      display: flex; align-items: center; gap: 5px;
      padding: 6px 10px; border-radius: 10px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.1);
      cursor: pointer; transition: all .2s; user-select: none;
    }
    .lang-selector:hover { border-color: rgba(167,139,250,0.4); background: rgba(255,255,255,0.08); }
    .lang-flag { font-size: 16px; line-height: 1; }
    .lang-code { font-size: 11px; font-weight: 600; color: rgba(255,255,255,0.7); }
    .lang-caret { font-size: 10px; color: rgba(255,255,255,0.35); transition: transform .2s; }
    .lang-caret.open { transform: rotate(180deg); }
    .lang-dropdown {
      position: absolute; top: calc(100% + 8px);
      right: 0; min-width: 180px;
      background: #13102a;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 14px; overflow: hidden;
      box-shadow: 0 12px 40px rgba(0,0,0,0.5);
      z-index: 1000;
      animation: dropDown .15s ease;
    }
    @keyframes dropDown { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
    .lang-option {
      width: 100%; display: flex; align-items: center; gap: 10px;
      padding: 10px 14px; background: transparent; border: none;
      cursor: pointer; transition: background .15s; text-align: left;
    }
    .lang-option:hover { background: rgba(255,255,255,0.05); }
    .lang-option.active { background: rgba(124,58,237,0.12); }
    .lang-opt-flag { font-size: 18px; flex-shrink: 0; }
    .lang-opt-info { flex: 1; display: flex; flex-direction: column; gap: 1px; }
    .lang-opt-label { font-size: 13px; font-weight: 500; color: #fff; }
    .lang-opt-currency { font-size: 11px; color: rgba(255,255,255,0.35); }
    .lang-check { font-size: 12px; color: #a78bfa; font-weight: 600; }
  `]
})
export class LanguageSelector {
  ls = inject(LanguageService);
  languages = LANGUAGES;
  isOpen = false;

  get current() { return this.ls.config; }

  toggleOpen(e: Event) {
    e.stopPropagation();
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      // Close when clicking outside
      setTimeout(() => {
        const close = () => { this.isOpen = false; document.removeEventListener('click', close); };
        document.addEventListener('click', close);
      }, 0);
    }
  }

  select(lang: Language) {
    this.ls.setLanguage(lang);
    this.isOpen = false;
  }
}
