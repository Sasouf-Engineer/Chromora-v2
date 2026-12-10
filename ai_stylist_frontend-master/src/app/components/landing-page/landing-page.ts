import { Component, ElementRef, HostListener, OnDestroy, OnInit, AfterViewInit, ViewChild, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Authservice } from '../../services/authservice';
import { LanguageService } from '../../services/language.service';
import { LandingPrefsService, LandingCurrency } from '../../services/landing-prefs.service';
import { LoginForm } from '../login-form/login-form';
import { RegisterForm } from '../register-form/register-form';
import { AppIcon } from '../landing-ui/app-icon';
import { tx } from '../landing-ui/tx';
import { LandingNavbar } from '../landing/landing-navbar';
import { LandingHero } from '../landing/landing-hero';
import { LandingFloatingTools } from '../landing/landing-floating-tools';
import { LandingServices } from '../landing/landing-services';
import { LandingPricing } from '../landing/landing-pricing';
import { LandingLegalModal } from '../landing/landing-legal-modal';
import { LandingLoader } from '../landing/landing-loader';

/**
 * Landing page — design ported from Chromora-v0.3 (React) to Angular.
 * Authentication is unchanged: every "sign up / login / enter" action opens the existing
 * auth modal (LoginForm / RegisterForm → Authservice), and logged-in users are still
 * redirected to /home on load.
 */
@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    RouterLink, LoginForm, RegisterForm, AppIcon,
    LandingNavbar, LandingHero, LandingFloatingTools, LandingServices, LandingPricing, LandingLegalModal, LandingLoader,
  ],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-page.html',
  styleUrls: ['./landing-v03.css', './landing-page.css'],
})
export class LandingPage implements OnInit, AfterViewInit, OnDestroy {
  private authService = inject(Authservice);
  private router = inject(Router);
  private ls = inject(LanguageService);
  prefs = inject(LandingPrefsService);

  lang = this.ls.language;
  isRtl = computed(() => this.lang() === 'ar');
  isLight = computed(() => this.prefs.theme() === 'light');

  // ---- Auth modal (unchanged behaviour) ----
  isAuthModalOpen = signal(false);
  authMode = signal<'login' | 'signup'>('signup');

  // ---- Page chrome ----
  showLoader = signal(true);
  legalOpen = signal(false);
  showScrollTop = signal(false);
  currencies: LandingCurrency[] = ['TND', 'USD', 'EUR'];
  languages = ['en', 'fr', 'ar'] as const;

  // ---- Text ----
  t = computed(() => {
    const l = this.lang();
    return {
      fitTitle: tx(l, 'From Photograph to Wardrobe', 'Du Portrait à votre Garde-robe', 'من الصورة الشخصية إلى خزانة الملابس'),
      fitDesc: tx(l, 'The user journey, told as a private fitting session.', "Le parcours créatif, raconté comme une séance d'essayage privée.", 'رحلتكِ الجمالية الفريدة، تروى كجلسة قياس حصرية.'),
      houseTitle: tx(l, 'Why Chromora?', 'Pourquoi Chromora ?', 'لماذا دار كرومورا؟'),
      houseDesc: tx(l, 'Real differentiators of the Maison standard.', "Les atouts et innovations uniques de la Maison.", 'مزايا وخصائص استثنائية تنفرد بها الدار.'),
      pricingTitle: tx(l, 'Take Your Place in the House', 'Prenez Place au Sein de la Maison', 'احجز مكانك في أرقى دور الأزياء'),
      pricingDesc: tx(l, 'Three membership tiers matching your boutique demands.', "Trois niveaux de partenariat adaptés aux besoins des marques.", 'ثلاثة مستويات للعضوية تتناسب تماماً مع طموحاتكِ وتصميماتكِ.'),
      testimonialsTitle: tx(l, 'What Our Clients Say', 'Les Voix de la Maison', 'أصداء الدار الإيجابية'),
      invitationTitle: tx(l, 'Your atelier awaits.', 'Votre atelier vous attend.', 'أتيليه التصميم في انتظاركِ.'),
      invitationDesc: tx(l,
        'One photograph is all it takes. Step inside, name the occasion, and let the house dress you.',
        "Un simple portrait suffit. Entrez, précisez l'occasion, et laissez la Maison vous habiller.",
        'صورة واحدة فقط هي كل ما نطلبه. ادخلي الأتيليه، حددي مناسبتكِ، ودعي الدار تختار لكِ أفخر الأثواب.'),
      enterBtn: tx(l, 'Enter Chromora', 'Entrer dans Chromora', 'دخول كرومورا'),
      brandPortal: tx(l, 'Brand Portal', 'Portail de Marque', 'بوابة العلامات'),
      rights: tx(l, '© 2026 Chromora. All rights reserved.', '© 2026 Chromora. Tous droits réservés.', '© 2026 كرومورا. جميع الحقوق محفوظة.'),
      baseDesc: tx(l, 'Based in Tunisia, Innovating for the World.', 'Basé en Tunisie, Innovateur pour le Monde.', 'تأسست في تونس، لنبتكر من أجل العالم.'),
      themeLbl: tx(l, 'Theme', 'Thème', 'المظهر'),
      darkLbl: tx(l, 'Dark', 'Sombre', 'داكن'),
      lightLbl: tx(l, 'Light', 'Clair', 'فاتح'),
      currencyLbl: tx(l, 'Currency', 'Devise', 'العملة'),
      languageLbl: tx(l, 'Language', 'Langue', 'اللغة'),
      ambTitle: tx(l, 'The Brand Ambassadors System', "Le Système d'Ambassadeurs de Marque", 'نظام سفراء دار كرومورا'),
      ambDesc: tx(l,
        'Join our premier creator ecosystem. Lead the revolution in generative haute couture fitting while earning up to 50% B2C and 60% B2B recurring commissions, unlocking custom 3D digital avatars, and gaining VIP access to Paris & Milan fashion showcases.',
        "Rejoignez notre écosystème de créateurs d'élite. Participez à l'essor du stylisme virtuel avec jusqu'à 50% B2C et 60% B2B de commissions récurrentes, des avatars 3D sur-mesure et des invitations VIP aux Fashion Weeks.",
        'انضم إلى منظومة صناع المحتوى النخبوية. شارك في قيادة مستقبل الأزياء الافتراضية مع نسب عمولة تصل إلى 50% B2C و60% B2B، ومجسمات رقمية مخصصة، ودعوات حصرية لأسابيع الموضة العالمية.'),
      ambBtn: tx(l, 'Discover the Brand Ambassadors System', "Découvrir le Système d'Ambassadeurs", 'استكشاف نظام سفراء الدار'),
      join: tx(l, 'Join the Waiting List', "Rejoindre la Liste d'Attente", 'الانضمام لقائمة الانتظار'),
    };
  });

  fittingSteps = computed(() => {
    const l = this.lang();
    return [
      { numeral: 'I', title: 'Arrive', body: tx(l,
        'Create your account and your private atelier opens — in English, French, or Arabic.',
        "Créez votre profil de couture et accédez instantanément à l'Atelier en français, anglais ou arabe.",
        'سجلي حسابكِ لتفتح لكِ بوابات الأتيليه الافتراضي الفاخر بثلاث لغات وتنسيقات حصرية.') },
      { numeral: 'II', title: 'Present', body: tx(l,
        'One photograph is all we ask. No measurements, no appointments, and no waiting room.',
        "Un simple portrait suffit. Pas besoin de mesures complexes ni de cabines d'attente.",
        'صورة واحدة فقط هي كل ما نطلبه منكِ لبدء القياس والتركيب دون مواعيد أو انتظار.') },
      { numeral: 'III', title: 'Be Styled', body: tx(l,
        'The AI reads the occasion, your palette, and your proportions — then composes the look.',
        "L'IA analyse l'occasion, vos proportions et conçoit un drapé idéal pour vous sublimer.",
        'يقوم الذكاء الاصطناعي بتحليل الأبعاد والمناسبة لتصميم القطع المذهلة المتناسقة.') },
      { numeral: 'IV', title: 'Keep It', body: tx(l,
        'Save it to your wardrobe, publish it to the house community, or buy every piece in one gesture.',
        'Enregistrez votre silhouette, partagez-la avec la Maison ou commandez les pièces.',
        'احفظي تصميمكِ في خزانتكِ، انشريه في مجتمع الدار أو اطلبيه فوراً من العلامات الشريكة.') },
    ];
  });

  houseCards = computed(() => {
    const l = this.lang();
    return [
      { title: 'Real Inventory', body: tx(l,
        'Every Shop the Look piece is a live item from a partner brand — real name, real color, real price, real stock. Never an invention.',
        "Chaque tenue conseillée provient d'une marque partenaire réelle, avec nom, couleur, prix et stock réels.",
        'كل قطعة نقترحها هي تصميم حقيقي متوفر لدى دور الأزياء العالمية الشريكة بالاسم والمقاس والمخزون الفعلي.') },
      { title: 'Composed for You', body: tx(l,
        "Every look is styled against your photograph and your occasion. One outfit, chosen the way a stylist chooses — never a wall of options.",
        "Chaque look est pensé pour vous et selon votre profil. Une silhouette sur mesure, loin des recommandations génériques.",
        'نحن لا نعرض قائمة مكررة، بل يُصمم التنسيق خصيصاً ليناسب صورتكِ ومزاج المناسبة كأخصائي أزياء شخصي.') },
      { title: 'Three Languages', body: tx(l,
        'Full service in English, French, and Arabic — right-to-left included — with live currency across USD, EUR, and TND.',
        "Une expérience fluide en français, anglais et arabe — avec prise en charge du RTL et conversion de devises.",
        'خدمة خياطة متكاملة باللغات العربية والفرنسية والإنجليزية مع دعم كامل لاتجاهات النصوص والعملات المحلية.') },
      { title: 'A Community of Taste', body: tx(l,
        "Publish your looks, rate the house's work, enter the monthly contest, and build a following inside the maison.",
        'Publiez vos designs, votez pour les créations de la Maison, et rejoignez un cercle d\'esthètes passionnés.',
        'انشري تنسيقاتكِ، وشاركي آرائكِ الإبداعية في مجتمع الدار الراقي وشاركي في مسابقات التصميم الشهرية.') },
    ];
  });

  stats = [
    { value: '1', label: 'Photograph to begin' },
    { value: '3', label: 'Languages, RTL included' },
    { value: '∞', label: 'Looks to compose' },
    { value: '24/7', label: 'The atelier never closes' },
  ];

  testimonials = [
    { quote: "Chromora's AI models gave our couture campaign an elegant, futuristic edge we couldn't have achieved in any physical studio photoshoot.", name: 'Alex Thorne', role: "Creative Director at 'CYBERWEAR'" },
    { quote: "The virtual try-on and live catalogue synchronizations are complete game-changers. Our brand's user conversions increased by 30%!", name: 'Sofia Chen', role: "CEO of 'Eclat Boutique'" },
    { quote: 'As a young label, photoshoots are often cost-prohibitive. Chromora provided world-class catalog mockups in our first evening.', name: 'Ben Carter', role: "Founder of 'Urban Canvas'" },
  ];

  // ---- Custom cursor glow (kept from v2; v0.3 has the same effect) ----
  @ViewChild('cursorRing') cursorRingEl?: ElementRef<HTMLDivElement>;
  @ViewChild('cursorDot') cursorDotEl?: ElementRef<HTMLDivElement>;
  private cursorTargetX = 0;
  private cursorTargetY = 0;
  private cursorRingX = 0;
  private cursorRingY = 0;
  private cursorRafId = 0;
  private prefersReducedMotion = false;
  private cursorMoveHandler = (e: MouseEvent) => {
    this.cursorTargetX = e.clientX;
    this.cursorTargetY = e.clientY;
    if (this.cursorDotEl) {
      this.cursorDotEl.nativeElement.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }
    // Card spotlight: soft highlight following the cursor inside any glass card
    const card = (e.target as HTMLElement)?.closest?.('.landing-v03 .glass-card') as HTMLElement | null;
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }
  };

  async ngOnInit() {
    // Logged-in users still go straight to /home (unchanged).
    await this.checkAuthAndRedirect();
    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  private async checkAuthAndRedirect() {
    try {
      const isAuthenticated = await this.authService.verifyToken();
      if (isAuthenticated) this.router.navigate(['/home']);
    } catch {
      console.debug('User not authenticated, staying on landing page');
    }
  }

  ngAfterViewInit() {
    if (this.prefersReducedMotion || !this.cursorRingEl) return;
    const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? true;
    if (!hasFinePointer) return;
    document.addEventListener('mousemove', this.cursorMoveHandler);
    const ease = () => {
      this.cursorRingX += (this.cursorTargetX - this.cursorRingX) * 0.15;
      this.cursorRingY += (this.cursorTargetY - this.cursorRingY) * 0.15;
      if (this.cursorRingEl) {
        this.cursorRingEl.nativeElement.style.transform = `translate(${this.cursorRingX}px, ${this.cursorRingY}px)`;
      }
      this.cursorRafId = requestAnimationFrame(ease);
    };
    this.cursorRafId = requestAnimationFrame(ease);
  }

  ngOnDestroy() {
    document.removeEventListener('mousemove', this.cursorMoveHandler);
    if (this.cursorRafId) cancelAnimationFrame(this.cursorRafId);
  }

  @HostListener('window:scroll')
  onScroll() { this.showScrollTop.set(window.scrollY > 500); }

  scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  // ---- Auth modal (same API as before) ----
  openAuthModal(mode: 'login' | 'signup' = 'signup') {
    this.authMode.set(mode);
    this.isAuthModalOpen.set(true);
  }
  closeAuthModal() { this.isAuthModalOpen.set(false); }
  toggleAuthMode() { this.authMode.set(this.authMode() === 'login' ? 'signup' : 'login'); }

  setLang(code: 'en' | 'fr' | 'ar') { this.ls.setLanguage(code); }
  /**
   * The v0.3 ambassadors page ended in a fake (timer-only) apply form, so it is not ported.
   * Until a real application flow exists, the CTA opens a pre-filled email instead of a dead route.
   */
  goAmbassadors() {
    window.location.href = 'mailto:contact@chromora-ai.com?subject=' + encodeURIComponent('Brand Ambassador application');
  }
}
