// Data for the landing "Services" section, ported from Chromora-v0.3 (ServicesSection.tsx).
import type { Language } from '../../services/language.service';
import { Tri, tx } from '../landing-ui/tx';

export interface ServiceTool {
  id: string; number: string; title: string; tagline: string; subtitle: string; badge: string;
  simpleTag: string; description: string; imageSrc: string; features: string[]; icon: string;
}

export const SERVICES_I18N: Tri<Record<string, string>> = {
    en: {
      watermark: "SERVICES",
      eyebrow: "Maison Styling Services",
      title: "Our Fashion & Styling Services",
      desc: "Explore seven interactive AI tools designed to generate custom hyper-realistic models from scratch, try on clothes, find flattering colors, match poses, and discover complete outfits.",
      interactiveTab: "Interactive Preview",
      gridTab: "All 7 Services",
      capabilitiesHeading: "Key Benefits & How It Works",
      nextToolLabel: "Next Service",
    },
    fr: {
      watermark: "SERVICES",
      eyebrow: "Services de Stylisme",
      title: "Nos Services de Mode & Stylisme",
      desc: "Découvrez sept outils conçus pour générer des mannequins hyper-réalistes sur mesure, essayer des tenues, harmoniser les couleurs, reproduire des poses et composer des looks parfaits.",
      interactiveTab: "Aperçu Interactif",
      gridTab: "Les 7 Services",
      capabilitiesHeading: "Avantages Clés & Fonctionnement",
      nextToolLabel: "Service Suivant",
    },
    ar: {
      watermark: "خدماتنا",
      eyebrow: "خدمات التنسيق والأزياء",
      title: "خدمات الأزياء والتنسيق الذكي",
      desc: "اكتشفي سبع أدوات ذكية لتوليد عارضات أزياء فائقة الواقعية من الصفر، قياس الملابس افتراضياً، اختيار الألوان المتناسقة، تجربة الوضعيات، واستكمال إطلالتك بأناقة.",
      interactiveTab: "المعاينة التفاعلية",
      gridTab: "كافة الخدمات الـ 7",
      capabilitiesHeading: "المزايا وطريقة الاستخدام",
      nextToolLabel: "الخدمة التالية",
    },
  };

export function buildServiceTools(l: Language): ServiceTool[] {
  return [
    {
      id: "shop_the_look",
      number: "01",
      title: tx(l, "Shop the Look", "Shop the Look", "تسوق الإطلالة"),
      tagline: tx(l, "Real Items from Verified Brands", "Vrais articles de marques partenaires", "قطع حقيقية من ماركات معتمدة"),
      subtitle: tx(l, "Direct Boutique Shopping", "Achat direct en boutique", "شراء مباشر وفوري"),
      badge: "AUTHENTIC BRANDS",
      simpleTag: tx(l, "In-Stock Items", "En stock", "متوفر للشراء"),
      description:
        tx(l, "Discover the real clothing items behind each outfit. Every piece is sourced from verified partner brands with live pricing, available sizes, and one-click purchase links.", "Découvrez les vêtements réels qui composent chaque look et commandez-les directement auprès des marques partenaires, avec prix et tailles en temps réel.", "تصفحي قطع الملابس المعروضة في الإطلالة واشتريها مباشرة من الماركات الشريكة، بأسعار واضحة ومقاسات متوفرة دون أي تعقيد."),
      imageSrc: "/landing/shop-the-look.jpg",
      features: [
        tx(l, "Transparent pricing in TND, EUR, and USD", "Prix clairs (TND, EUR, USD)", "أسعار واضحة بالدينار واليورو والدولار"),
        tx(l, "Instant verification of sizes and stock in store", "Vérification directe des tailles disponibles", "التحقق المباشر من توفر المقاس والمخزون"),
        tx(l, "Direct links to buy the authentic items from the brand", "Lien direct vers la boutique de la marque", "رابط شراء مباشر للقطعة الأصلية"),
      ],
      icon: 'shopping-bag',
    },
    {
      id: "virtual_tryon",
      number: "02",
      title: tx(l, "Virtual Try-On", "Virtual Try-On", "القياس الافتراضي"),
      tagline: tx(l, "Try Outfits on Your Photo", "Essayez vos vêtements en photo", "جربي الملابس على صورتك"),
      subtitle: tx(l, "Lifelike Fitting Preview", "Aperçu réaliste et naturel", "معاينة المظهر والانسيابية"),
      badge: "VIRTUAL FITTING",
      simpleTag: tx(l, "Natural Drape", "Rendu naturel", "تجربة واقعية"),
      description:
        tx(l, "See how any garment looks and fits on your personal photo or digital model before purchasing, with realistic fabric drape, movement, and flattering proportions.", "Visualisez comment une robe, un costume ou un manteau tombe sur votre silhouette avant d'acheter, avec un rendu naturel des matières (soie, laine, cuir).", "شاهدي كيف يبدو الفستان أو البدلة على صورتك الشخصية أو عارضة رقمية قبل الشراء، مع انسيابية طبيعية للأقمشة مثل الحرير والصوف والجلد."),
      imageSrc: "/landing/virtual-try-on.jpg",
      features: [
        tx(l, "Realistic fall and drape for silk, cotton, wool, and leather", "Tombé fluide et réaliste des tissus", "انسيابية واقعية للأقمشة المختلفة"),
        tx(l, "Naturally adjusts to your personal body shape and height", "Adapté à votre morphologie personnelle", "ملاءمة دقيقة لشكل وقوام الجسم"),
        tx(l, "Quick virtual fitting without leaving home", "Essayage simple sans cabine physique", "معاينة سريعة دون الحاجة لغرفة قياس"),
      ],
      icon: 'layers',
    },
    {
      id: "generate_model",
      number: "03",
      title: tx(l, "Generate Model", "Generate Model (Avatar IA)", "توليد عارض أزياء"),
      tagline:
        tx(l, "Hyper-Realistic Custom AI Models from Scratch", "Création de mannequins IA hyper-réalistes sur mesure", "توليد عارضة أزياء فائقة الواقعية من الصفر بدقة متناهية"),
      subtitle:
        tx(l, "Anatomical & Hand Precision", "Yeux, cheveux, teint & anatomie des mains", "تخصيص كامل للعيون، الشعر، البشرة والأيدي"),
      badge: "AVATAR SYNTHESIS",
      simpleTag: tx(l, "Custom Avatar", "Modèle sur mesure", "عارض مخصص"),
      description:
        tx(l, "Generate hyper-realistic bespoke AI fashion models from scratch. Fine-tune every anatomical nuance with couture fidelity: eye pigmentation, hair texture and flow, natural skin undertones, and lifelike hand articulation.", "Générez un mannequin virtuel ultra-réaliste à partir de zéro : personnalisez la couleur des yeux, la texture des cheveux, le grain de peau et jusqu'à l'anatomie exacte des mains et des doigts.", "صممي عارضة أزياء رقمية مخصصة بالكامل بدقة فائقة الواقعية: حددي لون العيون والرموش، درجة ونعومة ولمعان الشعر، نضارة ولون البشرة ومسامها، وصولاً لأدق تفاصيل مفاصل وحركات اليدين."),
      imageSrc: "/landing/model-generator.jpg",
      features: [
        tx(l, "Custom eye colors, iris light reflections, and lash volume", "Nuances d'yeux, éclat de l'iris et volume des cils", "تخصيص لون العيون، بريق القزحية، والرموش"),
        tx(l, "Lifelike hair colors, strands, highlights, and volume", "Textures, reflets et mouvements capillaires naturels", "ألوان وتموجات شعر واقعية بانسيابية ناعمة"),
        tx(l, "Realistic skin undertones, natural lighting, and micro-pores", "Carnations et micro-textures de peau ultra-réalistes", "درجات بشرة واقعية مع مسام ونضارة طبيعية"),
        tx(l, "Anatomically flawless hands, fingernails, and pose gestures", "Mains et articulations des doigts rendues avec une anatomie parfaite", "أيدي طبيعية وأصابع متناسقة بدون أي تشوهات"),
      ],
      icon: 'user-plus',
    },
    {
      id: "ai_stylist",
      number: "04",
      title: tx(l, "AI Stylist", "AI Stylist", "المنسق الشخصي"),
      tagline: tx(l, "Curated Outfits for Any Event", "Tenues adaptées à vos sorties", "تنسيق كامل لمناسبتك"),
      subtitle: tx(l, "Personal Outfit Guidance", "Conseils de style personnalisés", "نصائح أزياء مخصصة"),
      badge: "PERSONAL STYLIST",
      simpleTag: tx(l, "Event Ready", "Sur mesure", "لكل المناسبات"),
      description:
        tx(l, "Tell us where you are going (gala, dinner, wedding, work, or casual weekend), and receive a fully coordinated head-to-toe outfit tailored to your personal taste.", "Indiquez votre événement (soirée, mariage, travail, week-end) et recevez une proposition de tenue élégante et complète, pensée pour vous.", "حددي مناسبتك (سهرة، عشاء عمل، عطلة نهاية الأسبوع)، وسيقوم المنسق باقتراح إطلالة متناسقة من الرأس إلى القدمين تناسب ذوقك وشخصيتك."),
      imageSrc: "/landing/ai-stylist.jpg",
      features: [
        tx(l, "Outfit ideas matched to the dress code and setting", "Idées adaptées au dress code et à l'événement", "اقتراحات مخصصة لنوع المناسبة ووقتها"),
        tx(l, "Balanced combination of clothes, shoes, and accessories", "Coordination harmonieuse des pièces et accessoires", "تنسيق متوازن بين الملابس والأحذية والإكسسوارات"),
        tx(l, "Helpful, easy-to-follow style tips for everyday elegance", "Astuces de style faciles à suivre", "نصائح أزياء بسيطة وسهلة التطبيق"),
      ],
      icon: 'sparkles',
    },
    {
      id: "mimic_pose",
      number: "05",
      title: tx(l, "Mimic Pose", "Mimic Pose", "محاكاة الوضعيات"),
      tagline: tx(l, "Match Any Model Stance", "Adaptez la pose et l'attitude", "تغيير وضعية ووقفة العارضة"),
      subtitle: tx(l, "Natural Pose Adaptation", "Mouvement & différentes postures", "معاينة الحركة والزوايا"),
      badge: "POSE ADAPTATION",
      simpleTag: tx(l, "Multiple Stances", "Poses dynamiques", "وضعيات متعددة"),
      description:
        tx(l, "Choose or upload any pose you like. The model will present your outfit matching that exact posture so you can preview how the fabric flows in movement.", "Sélectionnez ou envoyez une photo de pose : la tenue s'adapte immédiatement à cette posture pour voir comment le vêtement bouge et vit.", "اختاري أو ارفعي أي وضعية مفضلة لديكِ، لتقوم العارضة بارتداء زيكِ المفضل مع مطابقة الوقفة بدقة، مما يتيح لكِ رؤية كيف يتحرك القماش في مختلف الزوايا."),
      imageSrc: "/landing/mimic-pose.jpg",
      features: [
        tx(l, "Runway strides, seated poses, and casual stances", "Poses éditoriales et démarche défilé", "وضعيات منصات العرض والتصوير الاحترافي"),
        tx(l, "Fabric adjusts naturally to body movement and angles", "Ajustement naturel des plis avec le mouvement", "تكييف طيات الملابس وثناياها مع حركة الجسم"),
        tx(l, "Clear view of the outfit from dynamic angles", "Vision complète sous différents angles", "رؤية الإطلالة من زوايا تصوير متنوعة"),
      ],
      icon: 'camera',
    },
    {
      id: "color_harmony",
      number: "06",
      title: tx(l, "Color Harmony", "Color Harmony", "التناغم اللوني"),
      tagline: tx(l, "Flattering Color Palettes", "Palettes de couleurs flatteuses", "لوحات ألوان متناسقة ومشرقة"),
      subtitle: tx(l, "Complementary Shade Matching", "Teintes adaptées à votre teint", "تناسق الألوان مع البشرة"),
      badge: "COLOR HARMONY",
      simpleTag: tx(l, "Balanced Shades", "Harmonie des tons", "تناسق لوني"),
      description:
        tx(l, "Discover the best shades and color pairings that complement your skin tone and personal style, creating balanced palettes for day or evening wear.", "Trouvez les couleurs qui mettent le mieux en valeur votre teint et votre style, avec des associations de nuances équilibrées et élégantes.", "اكتشفي الألوان والدرجات التي تبرز جمال بشرتكِ وتتناغم مع ملابسكِ، مع اقتراحات لتركيبات لونية هادئة أو جريئة حسب رغبتكِ."),
      imageSrc: "/landing/color-harmony.jpg",
      features: [
        tx(l, "Shades curated to enhance your natural skin tone", "Sélection de teintes adaptées à votre carnation", "ألوان تبرز نضارة وإشراقة البشرة"),
        tx(l, "Harmonious color combinations for casual and formal wear", "Accords équilibrés pour le jour et le soir", "مجموعات لونية متناسقة للنهار والسهرة"),
        tx(l, "Smart accent colors for bags, scarves, and accessories", "Suggestions de touches de couleur et accessoires", "اقتراح ألوان مكملة للحقائب والأحذية"),
      ],
      icon: 'palette',
    },
    {
      id: "complete_look",
      number: "07",
      title: tx(l, "Complete My Look", "Complete My Look", "استكمال الإطلالة"),
      tagline: tx(l, "Smart Finishing Touches", "Ajoutez les pièces manquantes", "إضافة اللمسات والإكسسوارات الناقصة"),
      subtitle: tx(l, "Finishing Accessories", "Ensemble harmonieux de A à Z", "إطلالة متكاملة بدون حيرة"),
      badge: "OUTFIT COMPLETION",
      simpleTag: tx(l, "Complete Look", "Look complet", "تنسيق متكامل"),
      description:
        tx(l, "Have a favorite jacket or dress? Show it to us, and receive smart suggestions for matching shoes, bags, coats, and jewelry to complete your outfit with ease.", "Vous avez une pièce favorite ? Montrez-la et recevez des suggestions parfaites (chaussures, veste, sac) pour composer un look harmonieux.", "لديكِ قطعة مفضلة في خزانتكِ؟ ارفعي صورتها لنقترح لكِ الحذاء، الحقيبة، المعطف أو الإكسسوار المثالي الذي يكمل الإطلالة بأناقة."),
      imageSrc: "/landing/complete-my-look.jpg",
      features: [
        tx(l, "Finds the missing jacket, bag, shoes, or jewelry", "Trouve la pièce idéale (manteau, sac, bijoux)", "اقتراح القطع المفقودة (معطف، حقيبة، مجوهرات)"),
        tx(l, "Ensures full harmony with your starting garment", "Cohérence parfaite avec votre vêtement de base", "توافق تام مع أسلوب القطعة الأساسية"),
        tx(l, "Connects directly to available boutique items", "Articles réels disponibles en boutique", "قطع حقيقية متوفرة في المتاجر المعتمدة"),
      ],
      icon: 'eye',
    },
  ];
}

export const eyePresets = [
  { name: "Emerald Hazel", hex: "#4E7D56", details: "Iris depth with subtle golden flecks" },
  { name: "Sapphire Blue", hex: "#2B5876", details: "Crystal clarity & rich lash line" },
  { name: "Warm Amber", hex: "#8C5E28", details: "Sunlit honey tones & limbal ring glow" },
  { name: "Smoked Obsidian", hex: "#1F1B24", details: "High-contrast espresso black" },
];

export const hairPresets = [
  { name: "Espresso Waves", color: "Deep Brunette", texture: "Silk sheen" },
  { name: "Platinum Silk", color: "Cool Blonde", texture: "Strand flow" },
  { name: "Sunlit Chestnut", color: "Warm Auburn", texture: "Natural volume" },
  { name: "Midnight Coils", color: "Jet Black", texture: "Sculpted coils" },
];

export const skinPresets = [
  { name: "Porcelain Fair", hex: "#F4DFC8", undertone: "Neutral rose & micro-pores" },
  { name: "Warm Olive", hex: "#D4A373", undertone: "Golden radiance & satin glow" },
  { name: "Rich Bronze", hex: "#A66A38", undertone: "Warm terra & soft highlight" },
  { name: "Deep Ebony", hex: "#4A3328", undertone: "Cool espresso & velvet depth" },
];

export const handPresets = [
  { name: "Couture Gesture", desc: "Delicate finger curvature & manicured nails" },
  { name: "Runway Rest", desc: "Natural relaxed gesture with realistic skin creases" },
  { name: "Editorial Touch", desc: "Graceful wrist angle & micro-texture on knuckles" },
];

export const posePresets = [
  { name: "Runway Walk", desc: "Walking pose" },
  { name: "Side Angle", desc: "45° view" },
  { name: "Casual Stance", desc: "Relaxed" },
  { name: "Frontal View", desc: "Straight on" },
];

export const occasionsPresets = [
  { title: "Gala Evening", dressCode: "Elegant / Evening", vibe: "Sophisticated" },
  { title: "Seaside Dinner", dressCode: "Resort Chic", vibe: "Effortless Silk" },
  { title: "City Daytime", dressCode: "Modern Casual", vibe: "Clean & Polished" },
  { title: "Business Meeting", dressCode: "Tailored Smart", vibe: "Structured" },
];

export const colorPalettes: Record<string, { name: string; hex: string }[]> = {
  complementary: [
    { name: "Warm Amber", hex: "#F7C224" },
    { name: "Soft Cyan", hex: "#38BDF8" },
    { name: "Terracotta", hex: "#D46845" },
    { name: "Ivory", hex: "#FAF8F5" },
  ],
  triadic: [
    { name: "Sky Blue", hex: "#8DB4DE" },
    { name: "Blush Rose", hex: "#DFA5A9" },
    { name: "Slate Gray", hex: "#75717C" },
    { name: "Charcoal", hex: "#1A1720" },
  ],
  monochrome: [
    { name: "Obsidian", hex: "#121214" },
    { name: "Smoked Silver", hex: "#636B78" },
    { name: "Warm Greige", hex: "#A89F91" },
    { name: "Soft Cream", hex: "#E8DDD1" },
  ],
};

export const inventoryPieces = [
  { name: "Cropped Cashmere Hoodie", brand: "Atelier Carthage", price: "380 TND", status: "In Stock" },
  { name: "Tailored Pleated Jogger", brand: "Soleil Studios", price: "290 TND", status: "Available" },
  { name: "Minimalist Leather Sneakers", brand: "L'Étoile Footwear", price: "420 TND", status: "In Stock" },
];
