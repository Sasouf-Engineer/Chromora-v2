import { Component, ViewEncapsulation, computed, inject, output } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { AppIcon } from '../landing-ui/app-icon';
import { Tri } from '../landing-ui/tx';

const I18N: Tri<Record<string, string>> = {
  en: {
    topBadge: 'Modern Fashion & Styling',
    l1: 'Unlock', l2: 'Your', l3: 'Instant', l4: 'Aura',
    desc: 'Try on designer outfits virtually, find flattering colors for your skin tone, and discover complete looks from authentic fashion brands with ease.',
    btn: 'Enter Chromora',
    stat1Value: '90%', stat1Label: 'Avoid Clothes Returns',
    stat2Value: '100%', stat2Label: 'Fit & Color Confidence',
    live: 'Live Preview', guide: 'Style Guide', looks: 'Curated Designer Looks',
  },
  fr: {
    topBadge: 'Mode & Stylisme Contemporain',
    l1: 'Révélez', l2: 'Votre', l3: 'Aura', l4: 'Instantanée',
    desc: 'Essayez des tenues de créateurs en photo, trouvez vos couleurs idéales et composez des looks complets auprès de vraies marques de mode.',
    btn: 'Entrer dans Chromora',
    stat1Value: '90%', stat1Label: 'De Retours Évités',
    stat2Value: '100%', stat2Label: 'Confiance Coupe & Couleurs',
    live: 'Aperçu en Direct', guide: 'Guide de Style', looks: 'Silhouettes Élégantes & Tendance',
  },
  ar: {
    topBadge: 'عالم الأزياء والتنسيق العصري',
    l1: 'اكتشف', l2: 'هالتك', l3: 'الفورية', l4: 'الخالدة',
    desc: 'جربي قياس أحدث الأزياء افتراضياً، اختاري الألوان التي تبرز جمالكِ، ونسقي إطلالات متكاملة من ماركات عالمية بكل سهولة وبساطة.',
    btn: 'دخول كرومورا',
    stat1Value: '90%', stat1Label: 'تجنب إرجاع الملابس',
    stat2Value: '100%', stat2Label: 'تناسق المقاس والألوان',
    live: 'معاينة مباشرة', guide: 'دليل الأناقة', looks: 'إطلالات أنيقة ومختارة',
  },
};

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [AppIcon],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-hero.html',
})
export class LandingHero {
  private ls = inject(LanguageService);
  /** Primary CTA opens the existing signup modal (v0.3 pointed this at a waiting-list form). */
  enter = output<void>();
  t = computed(() => I18N[this.ls.language()]);
}
