import { Injectable, signal, effect } from '@angular/core';

export type Language = 'en' | 'fr' | 'ar';
export type Currency = 'USD' | 'EUR' | 'TND';

export interface LanguageConfig {
  code: Language;
  label: string;
  flag: string;
  currency: Currency;
  currencySymbol: string;
  currencyAfter: boolean; // true = "9.99 €", false = "$9.99"
  rtl: boolean;
  locale: string;
}

export const LANGUAGES: LanguageConfig[] = [
  { code: 'en', label: 'English',  flag: '🇬🇧', currency: 'USD', currencySymbol: '$',   currencyAfter: false, rtl: false, locale: 'en-US' },
  { code: 'fr', label: 'Français', flag: '🇫🇷', currency: 'EUR', currencySymbol: '€',   currencyAfter: true,  rtl: false, locale: 'fr-FR' },
  { code: 'ar', label: 'العربية',  flag: '🇸🇦', currency: 'TND', currencySymbol: 'TND', currencyAfter: true,  rtl: true,  locale: 'ar-TN' },
];

// Fallback rates if API fails (updated periodically)
const FALLBACK_RATES: Record<Currency, number> = {
  USD: 1,
  EUR: 0.92,
  TND: 3.08,
};

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  en: {
    // Navbar
    'nav.logout': 'Logout',
    'nav.styleDna': 'Style DNA',
    'nav.upgrade': 'Upgrade',
    // Tabs
    'tab.shopTheLook': 'Shop the Look',
    'tab.rateOutfit': 'Rate Outfit',
    'tab.colorHarmony': 'Color Harmony',
    'tab.aiStylist': 'AI Stylist',
    'tab.virtualTryOn': 'Virtual Try-On',
    'tab.generateModel': 'Generate Model',
    'tab.savedLooks': 'Saved Looks',
    'tab.community': 'Community',
    'tab.admin': 'Admin',
    // Shop the look
    'shop.title': 'Shop the Look',
    'shop.mode.free': 'Free style',
    'shop.mode.shop': '🛍️ Shop brands',
    'shop.filterBrand': 'Filter by brand',
    'shop.allBrands': 'All brands',
    'shop.occasion': 'Occasion',
    'shop.yourPhoto': 'Your photo',
    'shop.upload': 'Click to upload your photo',
    'shop.generate': '✨ Generate outfit',
    'shop.generating': 'Generating...',
    'shop.itemsInLook': 'Items in this look',
    'shop.total': 'Total look',
    'shop.shopAll': '🛍️ Shop all items',
    'shop.buy': 'Buy ↗',
    'shop.regenerate': '🔄 Regenerate',
    'shop.save': '❤️ Save look',
    'shop.saved': '✅ Saved!',
    'shop.styleReport': 'Style report',
    'shop.emptyTitle': 'Your outfit will appear here',
    'shop.emptySub': 'Upload your photo, choose an occasion, and hit Generate',
    'shop.loadingText': 'Creating your perfect look...',
    // Occasions
    'occ.businessCasual': 'Business casual',
    'occ.evening': 'Evening',
    'occ.weekend': 'Weekend',
    'occ.sport': 'Sport',
    'occ.beach': 'Beach',
    'occ.formal': 'Formal',
    'occ.weddingGuest': 'Wedding guest',
    // Categories
    'cat.top': 'Top',
    'cat.bottom': 'Bottom',
    'cat.footwear': 'Footwear',
    'cat.accessory': 'Accessory',
    // Pricing
    'pricing.title': 'Unlock your',
    'pricing.titleGradient': 'Instant AURA',
    'pricing.sub': 'Start free. Upgrade when you\'re ready. Cancel anytime.',
    'pricing.tag': '✦ CHROMORA PLANS',
    'pricing.currentPlan': 'Current plan',
    'pricing.mostPopular': 'Most popular',
    'pricing.free': 'Free forever',
    'pricing.upgrade': 'Upgrade to',
    'pricing.buyCredits': 'Buy credits →',
    'pricing.perMonth': '/mo',
    'pricing.creditsTitle': 'Buy Credits',
    'pricing.creditsSub': 'Use credits for any premium generation. They never expire.',
    'pricing.bestValue': 'Best value',
    'pricing.costPerCredit': 'per credit',
    'pricing.creditCosts': 'Credit costs per action',
    'pricing.comingSoon': 'Payment Coming Soon',
    'pricing.contactEmail': 'Contact via email',
    'pricing.trustSecure': '🔒 Secure',
    'pricing.trustNoFees': '💳 No hidden fees',
    'pricing.trustCancel': '🔄 Cancel anytime',
    'pricing.trustSupport': '📧 Support included',
    // Usage meter
    'usage.unlimited': '∞ Unlimited',
    'usage.upgrade': '⚡ Upgrade',
    // Style DNA
    'dna.title': 'Discover your Style DNA',
    'dna.sub': '5 quick questions to personalize your experience',
    'dna.skip': 'Skip for now →',
    'dna.finish': '✨ Unlock my personalized style',
    'dna.back': '← Back',
    'dna.question': 'Question',
    'dna.of': 'of',
    // Community
    'community.title': '✨ Community',
    'community.feed': 'Feed',
    'community.leaderboard': '🏆 Leaderboard',
    'community.contest': 'Contest — Active',
    'community.recent': '🕐 Recent',
    'community.topLiked': '❤️ Top liked',
    'community.allOccasions': 'All occasions',
    'community.publish': '🌟 Publish',
    'community.shopLook': '🛍️ Shoppable',
    'community.loadMore': 'Load more',
    'community.emptyTitle': 'No outfits yet this month',
    'community.emptySub': 'Be the first to publish your look!',
    'community.outfitName': 'Outfit name *',
    'community.outfitNamePlaceholder': '"Sunday brunch vibes"',
    'community.cancel': 'Cancel',
    'community.shopThisLook': '🛍️ Shop this look',
    'community.styleNotes': 'Style notes',
    'community.remove': '🗑️ Remove from community',
    // Toasts
    'toast.itemAdded': 'Item added!',
    'toast.itemUpdated': 'Item updated!',
    'toast.brandCreated': 'Brand created!',
    'toast.brandUpdated': 'Brand updated!',
    'toast.planAssigned': 'Plan assigned!',
    'toast.styleDnaSaved': 'Style DNA saved! Your recommendations are now personalized ✨',
    'toast.lookSaved': 'Look saved!',
    'toast.published': 'Outfit published to community!',
    // Saved looks
    'saved.title': 'My Looks',
    'saved.all': 'All',
    'saved.shop': '🛍️ Shop brands',
    'saved.freeStyle': '✨ Free style',
    'saved.emptyTitle': 'No saved looks yet',
    'saved.emptySub': 'Generate an outfit and save it to see it here',
    'saved.reshop': '🔄 Reshop',
    'saved.buyAll': '🛍️ Buy all',
    'saved.findItems': '🏷️ Find items',
    'saved.regenerate': '✨ Regenerate',
    'saved.delete': '🗑️',
    // General
    'general.saving': 'Saving...',
    'general.loading': 'Loading...',
    'general.error': 'Something went wrong. Please try again.',
    'shop.mode': 'Mode',
    'shop.mode.complete': '✂️ Complete my look',
    'shop.complete.title': 'Complete My Look',
    'shop.complete.desc': 'Upload your outfit photo — AI detects what you are wearing and suggests only the missing pieces from our brand catalog.',
    'shop.complete.emptyTitle': 'Upload your outfit to find missing pieces',
    'shop.complete.loading': 'Analyzing your outfit and finding missing pieces...',
    'shop.complete.resultsTitle': 'Missing pieces for your look',
    'shop.complete.missingPieces': 'Missing pieces',
  },

  fr: {
    'nav.logout': 'Déconnexion',
    'nav.styleDna': 'Style DNA',
    'nav.upgrade': 'Améliorer',
    'tab.shopTheLook': 'Acheter le Look',
    'tab.rateOutfit': 'Évaluer la tenue',
    'tab.colorHarmony': 'Harmonie des couleurs',
    'tab.aiStylist': 'Styliste IA',
    'tab.virtualTryOn': 'Essayage virtuel',
    'tab.generateModel': 'Générer un modèle',
    'tab.savedLooks': 'Looks sauvegardés',
    'tab.community': 'Communauté',
    'tab.admin': 'Admin',
    'shop.title': 'Acheter le Look',
    'shop.mode.free': 'Style libre',
    'shop.mode.shop': '🛍️ Marques partenaires',
    'shop.filterBrand': 'Filtrer par marque',
    'shop.allBrands': 'Toutes les marques',
    'shop.occasion': 'Occasion',
    'shop.yourPhoto': 'Votre photo',
    'shop.upload': 'Cliquez pour télécharger votre photo',
    'shop.generate': '✨ Générer une tenue',
    'shop.generating': 'Génération en cours...',
    'shop.itemsInLook': 'Articles dans ce look',
    'shop.total': 'Total du look',
    'shop.shopAll': '🛍️ Acheter tous les articles',
    'shop.buy': 'Acheter ↗',
    'shop.regenerate': '🔄 Régénérer',
    'shop.save': '❤️ Sauvegarder',
    'shop.saved': '✅ Sauvegardé !',
    'shop.styleReport': 'Rapport de style',
    'shop.emptyTitle': 'Votre tenue apparaîtra ici',
    'shop.emptySub': 'Téléchargez votre photo, choisissez une occasion et cliquez sur Générer',
    'shop.loadingText': 'Création de votre look parfait...',
    'occ.businessCasual': 'Casual professionnel',
    'occ.evening': 'Soirée',
    'occ.weekend': 'Week-end',
    'occ.sport': 'Sport',
    'occ.beach': 'Plage',
    'occ.formal': 'Formel',
    'occ.weddingGuest': 'Invité de mariage',
    'cat.top': 'Haut',
    'cat.bottom': 'Bas',
    'cat.footwear': 'Chaussures',
    'cat.accessory': 'Accessoire',
    'pricing.title': 'Débloquez votre',
    'pricing.titleGradient': 'AURA Instantanée',
    'pricing.sub': 'Commencez gratuitement. Passez à un abonnement supérieur quand vous voulez.',
    'pricing.tag': '✦ PLANS CHROMORA',
    'pricing.currentPlan': 'Plan actuel',
    'pricing.mostPopular': 'Le plus populaire',
    'pricing.free': 'Gratuit pour toujours',
    'pricing.upgrade': 'Passer à',
    'pricing.buyCredits': 'Acheter des crédits →',
    'pricing.perMonth': '/mois',
    'pricing.creditsTitle': 'Acheter des Crédits',
    'pricing.creditsSub': 'Utilisez des crédits pour toute génération premium. Ils n\'expirent jamais.',
    'pricing.bestValue': 'Meilleur rapport qualité-prix',
    'pricing.costPerCredit': 'par crédit',
    'pricing.creditCosts': 'Coût en crédits par action',
    'pricing.comingSoon': 'Paiement bientôt disponible',
    'pricing.contactEmail': 'Contacter par e-mail',
    'pricing.trustSecure': '🔒 Sécurisé',
    'pricing.trustNoFees': '💳 Sans frais cachés',
    'pricing.trustCancel': '🔄 Annulez à tout moment',
    'pricing.trustSupport': '📧 Support inclus',
    'usage.unlimited': '∞ Illimité',
    'usage.upgrade': '⚡ Améliorer',
    'dna.title': 'Découvrez votre Style DNA',
    'dna.sub': '5 questions rapides pour personnaliser votre expérience',
    'dna.skip': 'Passer pour l\'instant →',
    'dna.finish': '✨ Débloquer mon style personnalisé',
    'dna.back': '← Retour',
    'dna.question': 'Question',
    'dna.of': 'sur',
    'community.title': '✨ Communauté',
    'community.feed': 'Fil d\'actualité',
    'community.leaderboard': '🏆 Classement',
    'community.contest': 'Concours — En cours',
    'community.recent': '🕐 Récents',
    'community.topLiked': '❤️ Plus aimés',
    'community.allOccasions': 'Toutes les occasions',
    'community.publish': '🌟 Publier',
    'community.shopLook': '🛍️ Achetable',
    'community.loadMore': 'Charger plus',
    'community.emptyTitle': 'Aucune tenue ce mois-ci',
    'community.emptySub': 'Soyez le premier à publier votre look !',
    'community.outfitName': 'Nom de la tenue *',
    'community.outfitNamePlaceholder': '"Brunch du dimanche"',
    'community.cancel': 'Annuler',
    'community.shopThisLook': '🛍️ Acheter ce look',
    'community.styleNotes': 'Notes de style',
    'community.remove': '🗑️ Retirer de la communauté',
    'toast.itemAdded': 'Article ajouté !',
    'toast.itemUpdated': 'Article mis à jour !',
    'toast.brandCreated': 'Marque créée !',
    'toast.brandUpdated': 'Marque mise à jour !',
    'toast.planAssigned': 'Plan assigné !',
    'toast.styleDnaSaved': 'Style DNA sauvegardé ! Vos recommandations sont maintenant personnalisées ✨',
    'toast.lookSaved': 'Look sauvegardé !',
    'toast.published': 'Tenue publiée dans la communauté !',
    'saved.title': 'Mes Looks',
    'saved.all': 'Tous',
    'saved.shop': '🛍️ Marques partenaires',
    'saved.freeStyle': '✨ Style libre',
    'saved.emptyTitle': 'Aucun look sauvegardé',
    'saved.emptySub': 'Générez une tenue et sauvegardez-la pour la voir ici',
    'saved.reshop': '🔄 Racheter',
    'saved.buyAll': '🛍️ Tout acheter',
    'saved.findItems': '🏷️ Trouver des articles',
    'saved.regenerate': '✨ Régénérer',
    'saved.delete': '🗑️',
    'general.saving': 'Sauvegarde...',
    'general.loading': 'Chargement...',
    'general.error': "Quelque chose s'est mal passé. Veuillez réessayer.",
    'shop.mode': 'Mode',
    'shop.mode.complete': '✂️ Compléter mon look',
    'shop.complete.title': 'Compléter Mon Look',
    'shop.complete.desc': 'Téléchargez votre photo — l\'IA détecte ce que vous portez et suggère les pièces manquantes de notre catalogue.',
    'shop.complete.emptyTitle': 'Téléchargez votre tenue pour trouver les pièces manquantes',
    'shop.complete.loading': 'Analyse de votre tenue en cours...',
    'shop.complete.resultsTitle': 'Pièces manquantes pour votre look',
    'shop.complete.missingPieces': 'Pièces manquantes',
  },

  ar: {
    'nav.logout': 'تسجيل الخروج',
    'nav.styleDna': 'أسلوبي',
    'nav.upgrade': 'ترقية',
    'tab.shopTheLook': 'تسوق اللوك',
    'tab.rateOutfit': 'تقييم الملابس',
    'tab.colorHarmony': 'تناسق الألوان',
    'tab.aiStylist': 'المصمم الذكي',
    'tab.virtualTryOn': 'تجربة افتراضية',
    'tab.generateModel': 'إنشاء موديل',
    'tab.savedLooks': 'اللوكات المحفوظة',
    'tab.community': 'المجتمع',
    'tab.admin': 'الإدارة',
    'shop.title': 'تسوق اللوك',
    'shop.mode.free': 'أسلوب حر',
    'shop.mode.shop': '🛍️ ماركات شريكة',
    'shop.filterBrand': 'فلتر حسب الماركة',
    'shop.allBrands': 'كل الماركات',
    'shop.occasion': 'المناسبة',
    'shop.yourPhoto': 'صورتك',
    'shop.upload': 'انقر لرفع صورتك',
    'shop.generate': '✨ إنشاء اللوك',
    'shop.generating': 'جاري الإنشاء...',
    'shop.itemsInLook': 'قطع هذا اللوك',
    'shop.total': 'إجمالي اللوك',
    'shop.shopAll': '🛍️ تسوق كل القطع',
    'shop.buy': 'اشترِ ↗',
    'shop.regenerate': '🔄 إعادة إنشاء',
    'shop.save': '❤️ حفظ اللوك',
    'shop.saved': '✅ تم الحفظ!',
    'shop.styleReport': 'تقرير الأسلوب',
    'shop.emptyTitle': 'سيظهر لوكك هنا',
    'shop.emptySub': 'ارفع صورتك، اختر المناسبة، واضغط على إنشاء',
    'shop.loadingText': 'جاري إنشاء لوكك المثالي...',
    'occ.businessCasual': 'كاجوال عمل',
    'occ.evening': 'سهرة',
    'occ.weekend': 'عطلة نهاية الأسبوع',
    'occ.sport': 'رياضة',
    'occ.beach': 'شاطئ',
    'occ.formal': 'رسمي',
    'occ.weddingGuest': 'حفل زفاف',
    'cat.top': 'جزء علوي',
    'cat.bottom': 'جزء سفلي',
    'cat.footwear': 'أحذية',
    'cat.accessory': 'إكسسوار',
    'pricing.title': 'اكتشف',
    'pricing.titleGradient': 'جاذبيتك الفورية',
    'pricing.sub': 'ابدأ مجاناً. قم بالترقية عندما تريد. إلغاء في أي وقت.',
    'pricing.tag': '✦ خطط كروموراً',
    'pricing.currentPlan': 'خطتك الحالية',
    'pricing.mostPopular': 'الأكثر شعبية',
    'pricing.free': 'مجاني للأبد',
    'pricing.upgrade': 'الترقية إلى',
    'pricing.buyCredits': 'شراء رصيد →',
    'pricing.perMonth': '/شهر',
    'pricing.creditsTitle': 'شراء رصيد',
    'pricing.creditsSub': 'استخدم رصيدك لأي إنشاء مميز. لا تنتهي صلاحيته أبداً.',
    'pricing.bestValue': 'أفضل قيمة',
    'pricing.costPerCredit': 'لكل رصيد',
    'pricing.creditCosts': 'تكلفة الرصيد لكل إجراء',
    'pricing.comingSoon': 'الدفع قريباً',
    'pricing.contactEmail': 'التواصل عبر البريد',
    'pricing.trustSecure': '🔒 آمن',
    'pricing.trustNoFees': '💳 بدون رسوم خفية',
    'pricing.trustCancel': '🔄 إلغاء في أي وقت',
    'pricing.trustSupport': '📧 دعم شامل',
    'usage.unlimited': '∞ غير محدود',
    'usage.upgrade': '⚡ ترقية',
    'dna.title': 'اكتشف أسلوبك الفريد',
    'dna.sub': '5 أسئلة سريعة لتخصيص تجربتك',
    'dna.skip': 'تخطي الآن ←',
    'dna.finish': '✨ اكتشف أسلوبي الشخصي',
    'dna.back': 'رجوع →',
    'dna.question': 'سؤال',
    'dna.of': 'من',
    'community.title': '✨ المجتمع',
    'community.feed': 'المنشورات',
    'community.leaderboard': '🏆 الترتيب',
    'community.contest': 'مسابقة — جارية',
    'community.recent': '🕐 الأحدث',
    'community.topLiked': '❤️ الأكثر إعجاباً',
    'community.allOccasions': 'كل المناسبات',
    'community.publish': '🌟 نشر',
    'community.shopLook': '🛍️ قابل للشراء',
    'community.loadMore': 'تحميل المزيد',
    'community.emptyTitle': 'لا توجد لوكات هذا الشهر',
    'community.emptySub': 'كن أول من ينشر لوكه!',
    'community.outfitName': 'اسم اللوك *',
    'community.outfitNamePlaceholder': '"لوك برانش يوم الأحد"',
    'community.cancel': 'إلغاء',
    'community.shopThisLook': '🛍️ تسوق هذا اللوك',
    'community.styleNotes': 'ملاحظات الأسلوب',
    'community.remove': '🗑️ إزالة من المجتمع',
    'toast.itemAdded': 'تمت إضافة القطعة!',
    'toast.itemUpdated': 'تم تحديث القطعة!',
    'toast.brandCreated': 'تم إنشاء الماركة!',
    'toast.brandUpdated': 'تم تحديث الماركة!',
    'toast.planAssigned': 'تم تعيين الخطة!',
    'toast.styleDnaSaved': 'تم حفظ أسلوبك! توصياتك أصبحت مخصصة الآن ✨',
    'toast.lookSaved': 'تم حفظ اللوك!',
    'toast.published': 'تم نشر اللوك في المجتمع!',
    'saved.title': 'لوكاتي',
    'saved.all': 'الكل',
    'saved.shop': '🛍️ ماركات شريكة',
    'saved.freeStyle': '✨ أسلوب حر',
    'saved.emptyTitle': 'لا توجد لوكات محفوظة',
    'saved.emptySub': 'أنشئ لوكاً واحفظه لتراه هنا',
    'saved.reshop': '🔄 إعادة التسوق',
    'saved.buyAll': '🛍️ شراء الكل',
    'saved.findItems': '🏷️ البحث عن قطع',
    'saved.regenerate': '✨ إعادة إنشاء',
    'saved.delete': '🗑️',
    'general.saving': 'جاري الحفظ...',
    'general.loading': 'جاري التحميل...',
    'general.error': 'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
    'shop.mode': 'الوضع',
    'shop.mode.complete': '✂️ أكمل لوكي',
    'shop.complete.title': 'أكمل لوكي',
    'shop.complete.desc': 'ارفع صورة ملابسك — الذكاء الاصطناعي يكتشف ما ترتديه ويقترح القطع المفقودة من كتالوجنا.',
    'shop.complete.emptyTitle': 'ارفع صورة ملابسك للبحث عن القطع المفقودة',
    'shop.complete.loading': 'جاري تحليل ملابسك...',
    'shop.complete.resultsTitle': 'القطع المفقودة للوكك',
    'shop.complete.missingPieces': 'القطع المفقودة',
  }
};

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private _language = signal<Language>(this.getInitialLanguage());
  private _rates = signal<Record<Currency, number>>(FALLBACK_RATES);
  private _ratesLoaded = false;

  language = this._language.asReadonly();

  constructor() {
    // Apply RTL and fetch rates on init
    this.applyDirection();
    this.fetchExchangeRates();

    // Auto-apply direction when language changes
    effect(() => {
      this._language();
      this.applyDirection();
    });
  }

  get config(): LanguageConfig {
    return LANGUAGES.find(l => l.code === this._language()) || LANGUAGES[0];
  }

  // Reactive translation - use language() signal to trigger re-render
  get lang() { return this._language(); }

  t(key: string, fallback?: string): string {
    const lang = this._language();
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS['en']?.[key] || fallback || key;
  }

  // For use in templates where we need a bound function
  get translate() {
    return (key: string, fallback?: string): string => this.t(key, fallback);
  }

  setLanguage(lang: Language) {
    this._language.set(lang);
    localStorage.setItem('chromora_language', lang);
    document.documentElement.setAttribute('lang', lang);
  }

  // Format price in current currency
  formatPrice(usdAmount: number): string {
    const rate = this._rates()[this.config.currency];
    const converted = usdAmount * rate;
    const cfg = this.config;

    let formatted: string;
    if (cfg.currency === 'TND') {
      // Round to nearest whole dinar
      formatted = Math.ceil(converted).toString() + ' TND';
    } else if (cfg.currency === 'EUR') {
      // Round to 2 decimals, format French style
      const rounded = Math.ceil(converted * 100) / 100;
      formatted = rounded.toFixed(2).replace('.', ',') + ' €';
    } else {
      formatted = '$' + converted.toFixed(2);
    }
    return formatted;
  }

  // Get language prompt suffix for Gemini
  getAiLanguagePrompt(): string {
    switch (this._language()) {
      case 'fr': return '\n\nIMPORTANT: Respond entirely in French. Use professional French fashion terminology.';
      case 'ar': return '\n\nمهم: أجب باللغة العربية بالكامل. استخدم مصطلحات الموضة المهنية باللغة العربية.';
      default: return '';
    }
  }

  private getInitialLanguage(): Language {
    // Check localStorage first
    const saved = localStorage.getItem('chromora_language') as Language;
    if (saved && ['en', 'fr', 'ar'].includes(saved)) return saved;
    // Auto-detect from browser
    const browserLang = navigator.language?.toLowerCase() || '';
    if (browserLang.startsWith('fr')) return 'fr';
    if (browserLang.startsWith('ar')) return 'ar';
    return 'en';
  }

  private applyDirection() {
    const isRtl = this.config.rtl;
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', this._language());
    if (isRtl) {
      document.body.classList.add('rtl');
    } else {
      document.body.classList.remove('rtl');
    }
  }

  private async fetchExchangeRates() {
    if (this._ratesLoaded) return;
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      if (response.ok) {
        const data = await response.json();
        if (data.rates) {
          this._rates.set({
            USD: 1,
            EUR: data.rates['EUR'] || FALLBACK_RATES.EUR,
            TND: data.rates['TND'] || FALLBACK_RATES.TND,
          });
          this._ratesLoaded = true;
          // Cache rates
          localStorage.setItem('chromora_rates', JSON.stringify({
            rates: this._rates(), timestamp: Date.now()
          }));
        }
      }
    } catch (e) {
      // Try cached rates
      const cached = localStorage.getItem('chromora_rates');
      if (cached) {
        const parsed = JSON.parse(cached);
        // Use cached if less than 24 hours old
        if (Date.now() - parsed.timestamp < 86400000) {
          this._rates.set(parsed.rates);
        }
      }
      // Otherwise use fallback (already set)
    }
  }
}
