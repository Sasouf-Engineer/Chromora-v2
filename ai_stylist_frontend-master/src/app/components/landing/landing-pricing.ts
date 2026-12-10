import { NgTemplateOutlet } from '@angular/common';
import { Component, ViewEncapsulation, computed, inject, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LanguageService } from '../../services/language.service';
import { LandingPrefsService } from '../../services/landing-prefs.service';
import { AppIcon } from '../landing-ui/app-icon';
import { Tri } from '../landing-ui/tx';
import { Bundle, PRICING_DATA } from './pricing.data';

const I18N: Tri<Record<string, string>> = {
  en: {
    tabSubs: 'Consumer Subscriptions', tabPayg: 'Pay-As-You-Go', tabB2B: 'Brand Catalog Tiers', tabBundles: 'Special Bundles',
    b2cBundles: 'Consumer Passes', b2bBundles: 'Brand Annual Passes', perMonth: 'month', perPack: 'pack',
    billingCycle: 'billed monthly', originalVal: 'original', selectBtn: 'Select Tier', contactBtn: 'Contact House of Chromora',
  },
  fr: {
    tabSubs: 'Abonnements Particuliers', tabPayg: 'Crédits à la carte', tabB2B: 'Abonnements Marques', tabBundles: 'Packs Économiques',
    b2cBundles: 'Abonnements Annuels', b2bBundles: 'Abonnements Annuels Marques', perMonth: 'mois', perPack: 'pack',
    billingCycle: 'facturé mensuellement', originalVal: 'original', selectBtn: 'Sélectionner', contactBtn: 'Contacter la Maison',
  },
  ar: {
    tabSubs: 'اشتراكات الأفراد', tabPayg: 'الدفع حسب الاستخدام', tabB2B: 'باقات العلامات التجارية', tabBundles: 'الباقات والعروض الخاصة',
    b2cBundles: 'باقات الأفراد السنوية', b2bBundles: 'الباقات السنوية للعلامات', perMonth: 'شهرياً', perPack: 'حزمة',
    billingCycle: 'فاتورة شهرية', originalVal: 'الأصلي', selectBtn: 'اختر الباقة', contactBtn: 'اتصل بدار كرومورا',
  },
};

type Category = 'b2c_subs' | 'payg' | 'b2b' | 'bundles';

@Component({
  selector: 'app-landing-pricing',
  standalone: true,
  imports: [AppIcon, NgTemplateOutlet],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-pricing.html',
})
export class LandingPricing {
  private ls = inject(LanguageService);
  private prefs = inject(LandingPrefsService);
  private router = inject(Router);

  /** Consumer "Select tier / Buy" buttons → open the existing signup modal in the parent. */
  selectConsumerPlan = output<void>();

  data = PRICING_DATA;
  lang = this.ls.language;
  t = computed(() => I18N[this.lang()]);
  isLight = computed(() => this.prefs.theme() === 'light');
  currency = this.prefs.currency;

  activeCategory = signal<Category>('b2c_subs');
  bundleType = signal<'b2c' | 'b2b'>('b2c');

  tabs: { key: Category; icon: string; label: string }[] = [
    { key: 'b2c_subs', icon: 'sparkles', label: 'tabSubs' },
    { key: 'payg', icon: 'coins', label: 'tabPayg' },
    { key: 'b2b', icon: 'building', label: 'tabB2B' },
    { key: 'bundles', icon: 'percent', label: 'tabBundles' },
  ];

  symbol = computed(() => this.currency() === 'USD' ? '$' : this.currency() === 'EUR' ? '€' : 'DT');

  /** Prices are stored in TND; approximate conversion matches v0.3 (1 TND ≈ 0.32 USD ≈ 0.30 EUR). */
  fmt(tnd: number | undefined): string {
    const v = tnd ?? 0;
    if (v === 0) return '0.00';
    const c = this.currency();
    if (c === 'USD') return (v * 0.32).toFixed(2);
    if (c === 'EUR') return (v * 0.30).toFixed(2);
    return v.toFixed(2);
  }

  discountText(b: Bundle): string {
    return b.discount_percentage != null ? `${b.discount_percentage}% OFF` : 'SAVE BIG';
  }
  originalMonthly(b: Bundle): number {
    if (b.original_monthly_price) return b.original_monthly_price;
    if (b.original_quarterly_price) return b.original_quarterly_price / 3;
    return 0;
  }

  goBrandPortal() { this.router.navigate(['/brand-portal']); }
}
