import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../services/language.service';
import { PlanInfo } from '../../services/subscription.service';

// Maps tab ID → feature key in planInfo
const TAB_FEATURE_MAP: Record<string, string> = {
  'shop-the-look':  'shopCard',
  'ai-stylist':     'aiStylist',
  'rate-outfit':    'rateOutfit',
  'color-harmony':  'colorHarmony',
  'virtual-try-on': 'tryOn',
  'generate-model': 'generateModel',
  'mimick-pose':    'tryOn',
  'saved-looks':    '',
  'community':      'monthlyPublishes',
};

const TAB_LABELS: Record<string, string> = {
  'shop-the-look':  '🛍️ Shop',
  'ai-stylist':     '✨ AI Stylist',
  'rate-outfit':    '⭐ Rate',
  'color-harmony':  '🎨 Colors',
  'virtual-try-on': '👗 Try-On',
  'generate-model': '🤖 Model',
  'mimick-pose':    '🕺 Mimick Pose',
  'saved-looks':    '💾 Saved',
  'community':      '🌟 Community',
};

@Component({
  selector: 'app-usage-meter',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (planInfo) {
      <div class="usage-meter" (click)="upgradeClick.emit()">

        <!-- Plan badge -->
        <div class="plan-badge" [class]="'plan-' + planInfo.plan.toLowerCase()">
          {{planLabel}}
        </div>

        <!-- Current tab usage (compact single row) -->
        @if (currentFeat && currentFeat.enabled !== false) {
          <div class="current-usage">
            <span class="cu-tab-label">{{currentTabLabel}}</span>
            <div class="cu-bar-wrap">
              <div class="cu-bar-fill"
                   [style.width.%]="pct(currentFeat)"
                   [class.cu-bar-full]="currentFeat.remaining === 0 && !currentFeat.unlimited">
              </div>
            </div>
            <span class="cu-count" [class.exhausted]="currentFeat.remaining === 0 && !currentFeat.unlimited">
              @if (currentFeat.unlimited) { ∞ }
              @else { {{currentFeat.used}}/{{currentFeat.limit}} }
            </span>
          </div>
        } @else if (currentFeat && currentFeat.enabled === false) {
          <!-- Feature locked on current plan -->
          <div class="locked-hint">
            {{currentTabLabel}} — <span class="locked-text">locked</span>
          </div>
        }

        <!-- Credits badge if PAYG -->
        @if (planInfo.credits > 0) {
          <div class="credits-badge">💳 {{planInfo.credits}} cr</div>
        }

        <!-- Upgrade CTA for free/payg -->
        @if (planInfo.plan === 'FREE' || planInfo.plan === 'PAYG') {
          <button class="upgrade-cta">{{ls.t('usage.upgrade', '⚡ Upgrade')}}</button>
        }

      </div>
    }
  `,
  styles: [`
    .usage-meter {
      display: flex; align-items: center; gap: 8px; cursor: pointer;
      padding: 5px 10px; border-radius: 10px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      transition: all .2s; max-width: 380px;
    }
    .usage-meter:hover { border-color: #7c3aed; }

    .plan-badge {
      font-size: 11px; font-weight: 600; padding: 3px 8px;
      border-radius: 20px; white-space: nowrap; flex-shrink: 0;
    }
    .plan-free       { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.5); }
    .plan-payg       { background: rgba(245,158,11,0.15);  color: #fbbf24; border: 1px solid rgba(245,158,11,0.2); }
    .plan-style_plus { background: rgba(109,92,231,0.2);   color: #a78bfa; border: 1px solid rgba(109,92,231,0.2); }
    .plan-pro        { background: rgba(245,158,11,0.2);   color: #f59e0b; border: 1px solid rgba(245,158,11,0.2); }

    /* Current tab usage row */
    .current-usage { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; }
    .cu-tab-label  { font-size: 11px; color: rgba(255,255,255,0.45); white-space: nowrap; flex-shrink: 0; }
    .cu-bar-wrap   { flex: 1; height: 4px; background: rgba(255,255,255,0.08); border-radius: 2px; overflow: hidden; min-width: 40px; }
    .cu-bar-fill   { height: 100%; background: linear-gradient(90deg,#7c3aed,#a78bfa); border-radius: 2px; transition: width .4s; }
    .cu-bar-fill.cu-bar-full { background: linear-gradient(90deg,#ef4444,#dc2626); }
    .cu-count      { font-size: 11px; color: rgba(255,255,255,0.3); white-space: nowrap; flex-shrink: 0; }
    .cu-count.exhausted { color: #ef4444; font-weight: 600; }

    /* Locked hint */
    .locked-hint  { font-size: 11px; color: rgba(255,255,255,0.3); white-space: nowrap; }
    .locked-text  { color: #f59e0b; }

    /* Credits */
    .credits-badge {
      font-size: 11px; padding: 3px 7px; border-radius: 20px; flex-shrink: 0;
      background: rgba(245,158,11,0.12); color: #fbbf24;
      border: 1px solid rgba(245,158,11,0.2); white-space: nowrap;
    }

    /* Upgrade CTA */
    .upgrade-cta {
      font-size: 11px; padding: 3px 9px; flex-shrink: 0;
      background: linear-gradient(135deg,#7c3aed,#4f46e5);
      border: none; border-radius: 8px; color: #fff; cursor: pointer;
      font-weight: 500; white-space: nowrap;
    }
  `]
})
export class UsageMeter {
  @Input() planInfo: PlanInfo | null = null;
  @Input() activeTab: string = '';
  @Output() upgradeClick = new EventEmitter<void>();

  ls = inject(LanguageService);

  get planLabel(): string {
    const m: Record<string,string> = {
      FREE: 'Free', STYLE_PLUS: 'Style+', PRO: 'Pro', PAYG: 'Pay-as-you-go'
    };
    return m[this.planInfo?.plan || 'FREE'] || 'Free';
  }

  get currentTabLabel(): string {
    return TAB_LABELS[this.activeTab] || '';
  }

  get currentFeat(): any {
    if (!this.planInfo || !this.activeTab) return null;
    const key = TAB_FEATURE_MAP[this.activeTab];
    if (!key) return null;
    return (this.planInfo as any)[key] || null;
  }

  pct(feat: any): number {
    if (!feat || feat.unlimited || feat.limit <= 0) return 0;
    return Math.min(100, (feat.used / feat.limit) * 100);
  }
}
