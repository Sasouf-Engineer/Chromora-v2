import { Component, ElementRef, HostListener, ViewChild, ViewEncapsulation, computed, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService, Language } from '../../services/language.service';
import { LandingPrefsService } from '../../services/landing-prefs.service';
import { AppIcon } from '../landing-ui/app-icon';
import { Tri } from '../landing-ui/tx';

type NavKey = 'services' | 'fitting' | 'house' | 'pricing' | 'testimonials';

// Section ids on the landing page for each nav entry.
const SECTION_IDS: Record<NavKey, string> = {
  services: 'services', fitting: 'fitting', house: 'house', pricing: 'pricing', testimonials: 'testimonials',
};

const I18N: Tri<Record<string, string>> = {
  en: {
    services: 'OUR SERVICES', fitting: 'HOW IT WORKS', house: 'WHY CHROMORA?', pricing: 'PRICING',
    testimonials: 'TESTIMONIALS', brandPortal: 'BRAND PORTAL', login: 'LOGIN', signup: 'SIGN UP',
    preferences: 'Studio Preferences', theme: 'Theme Mode', darkMode: 'Dark Mode', lightMode: 'Light Mode',
    language: 'Select Language', instantSync: 'Instant Studio Sync', dark: 'Dark', light: 'Light',
  },
  fr: {
    services: 'SERVICES', fitting: 'FONCTIONNEMENT', house: 'POURQUOI NOUS', pricing: 'TARIFS',
    testimonials: 'TÉMOIGNAGES', brandPortal: 'PORTAIL MARQUE', login: 'CONNEXION', signup: "S'INSCRIRE",
    preferences: 'Préférences Atelier', theme: 'Mode Thème', darkMode: 'Mode Sombre', lightMode: 'Mode Clair',
    language: 'Choisir la Langue', instantSync: 'Synchronisation Instantanée', dark: 'Sombre', light: 'Clair',
  },
  ar: {
    services: 'خدماتنا', fitting: 'كيف تعمل المنظومة', house: 'لماذا كرومورا؟', pricing: 'الأسعار',
    testimonials: 'آراء العملاء', brandPortal: 'بوابة العلامات', login: 'تسجيل الدخول', signup: 'إنشاء حساب',
    preferences: 'تفضيلات الأتيليه', theme: 'مظهر الشاشة', darkMode: 'الوضع الداكن', lightMode: 'الوضع الفاتح',
    language: 'اختيار اللغة', instantSync: 'تحديث فوري للإعدادات', dark: 'داكن', light: 'فاتح',
  },
};

@Component({
  selector: 'app-landing-navbar',
  standalone: true,
  imports: [RouterLink, AppIcon],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './landing-navbar.html',
})
export class LandingNavbar {
  private ls = inject(LanguageService);
  prefs = inject(LandingPrefsService);

  /** Parent owns the (existing, working) auth modal; we only ask it to open. */
  openAuth = output<'login' | 'signup'>();

  lang = this.ls.language;
  t = computed(() => I18N[this.lang()]);
  navKeys: NavKey[] = ['services', 'fitting', 'house', 'pricing', 'testimonials'];
  mobileKeys: (NavKey | 'brandPortal')[] = ['services', 'fitting', 'house', 'pricing', 'testimonials', 'brandPortal'];
  languages: { code: Language; label: string; flag: string; badge: string; short: string }[] = [
    { code: 'en', label: 'English', flag: '🇬🇧', badge: 'EN', short: 'EN' },
    { code: 'fr', label: 'Français', flag: '🇫🇷', badge: 'FR', short: 'FR' },
    { code: 'ar', label: 'العربية', flag: '🇹🇳', badge: 'AR', short: 'العربية' },
  ];

  mobileMenuOpen = signal(false);
  preferencesOpen = signal(false);
  scrollProgress = signal(0);
  activeSection = signal<NavKey | null>(null);

  @ViewChild('prefsDesktop') prefsDesktop?: ElementRef<HTMLElement>;
  @ViewChild('prefsMobile') prefsMobile?: ElementRef<HTMLElement>;

  @HostListener('window:scroll')
  onScroll() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    this.scrollProgress.set(total > 0 ? (window.scrollY / total) * 100 : 0);

    // Simple scroll-spy: the last section whose top has passed 35% of the viewport.
    let current: NavKey | null = null;
    for (const key of this.navKeys) {
      const el = document.getElementById(SECTION_IDS[key]);
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = key;
    }
    this.activeSection.set(current);
  }

  @HostListener('document:mousedown', ['$event'])
  onDocMouseDown(e: MouseEvent) {
    if (!this.preferencesOpen()) return;
    const target = e.target as Node;
    const insideDesktop = this.prefsDesktop?.nativeElement.contains(target);
    const insideMobile = this.prefsMobile?.nativeElement.contains(target);
    if (!insideDesktop && !insideMobile) this.preferencesOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() { this.preferencesOpen.set(false); }

  go(key: NavKey) {
    this.mobileMenuOpen.set(false);
    document.getElementById(SECTION_IDS[key])?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goTop() {
    this.mobileMenuOpen.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  auth(mode: 'login' | 'signup') {
    this.mobileMenuOpen.set(false);
    this.openAuth.emit(mode);
  }

  setLang(code: Language) { this.ls.setLanguage(code); }
}
