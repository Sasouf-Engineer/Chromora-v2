// Pricing data ported verbatim from Chromora-v0.3 (PricingSection.tsx). Prices are in TND.
// NOTE: these figures come from the v0.3 design repo — confirm they match the live billing plans before shipping.

export interface Plan { id: string; name: string; price: number; badge?: string; description: string; included_features: string[]; billing_cycle?: string }
export interface Pack { id: string; name: string; price: number; image_credits: number; price_per_image: number; description: string; included_features: string[] }
export interface BrandTier { id: string; name: string; price: number; catalog_cap: string; bundled_accounts: string; description: string; included_features: string[] }
export interface Bundle {
  id: string; name: string; billing_cycle: string; description: string; effective_monthly_price: number;
  original_monthly_price?: number; original_quarterly_price?: number; discount_percentage?: number;
  annual_billing_total?: number; discounted_quarterly_price?: number; savings_per_year?: number;
  included_features: string[];
}
export interface PricingData {
  b2c: { subscriptions: Plan[]; pay_as_you_go_packs: Pack[] };
  b2b: { brand_tiers: BrandTier[] };
  discounted_bundles: { b2c_annual_bundles: Bundle[]; b2b_annual_bundles: Bundle[] };
}

const raw = {
  currency: "TND",
  currency_symbol: "DT",
  b2c: {
    subscriptions: [
      {
        id: "b2c_free",
        name: "Free",
        price: 0.0,
        billing_cycle: "monthly",
        badge: "Trial",
        description: "Ideal for exploring AI fashion capabilities.",
        features_summary: {
          image_generations_monthly: 3,
          text_calls_monthly: 50,
          saved_looks_limit: 5,
          community_publishes_monthly: 1,
          community_likes_monthly: 50
        },
        included_features: [
          "2 AI Stylist / Free Style Image Generations",
          "1 Shop the Look (Image ON) Generation",
          "50 Text-based calls (15 Shop Brands OFF, 15 Complete My Look, 10 Rate My Outfit, 10 Color Harmony)",
          "5 Saved Looks lifetime database library limit",
          "1 Community Look publish per month (Contest Entry)",
          "50 Community Likes & Ratings per month",
          "Locked: Virtual Try-On, Mimick Pose, Generate Model"
        ]
      },
      {
        id: "b2c_style_plus",
        name: "Style+",
        price: 45.99,
        billing_cycle: "monthly",
        badge: "Popular",
        description: "For fashion enthusiasts looking for continuous AI outfit styling.",
        features_summary: {
          image_generations_monthly: 70,
          text_calls_monthly: 2000,
          saved_looks_limit: 25,
          community_publishes_monthly: 2,
          community_likes_monthly: 300
        },
        included_features: [
          "30 AI Stylist / Free Style Image Generations",
          "20 Shop the Look (Image ON) Generations",
          "10 Virtual Try-On Generations",
          "5 Mimick Pose & 5 Generate Model Generations",
          "2,000 Text-based calls (500 per text feature)",
          "25 Saved Looks lifetime database library limit",
          "2 Community Look publishes per month",
          "300 Community Likes & Ratings per month",
          "Priority generation queue access"
        ]
      },
      {
        id: "b2c_pro",
        name: "Pro",
        price: 79.99,
        billing_cycle: "monthly",
        badge: "Best Value",
        description: "Maximum creative freedom for power users and creators.",
        features_summary: {
          image_generations_monthly: 150,
          text_calls_monthly: 4000,
          saved_looks_limit: 100,
          community_publishes_monthly: 5,
          community_likes_monthly: 1000
        },
        included_features: [
          "60 AI Stylist / Free Style Image Generations",
          "40 Shop the Look (Image ON) Generations",
          "25 Virtual Try-On Generations",
          "15 Mimick Pose Generations",
          "10 Generate Model Generations",
          "4,000 Text-based calls (1,000 per text feature)",
          "100 Saved Looks lifetime database library limit",
          "5 Community Look publishes per month (5x Contest Entry Advantage)",
          "1,000 Community Likes & Ratings per month",
          "Top-tier instant GPU generation pipeline"
        ]
      }
    ],
    pay_as_you_go_packs: [
      {
        id: "payg_starter",
        name: "Starter Pack",
        price: 9.27,
        image_credits: 10,
        price_per_image: 0.93,
        description: "Flexible image credits on demand.",
        included_features: [
          "10 Image Generation Credits (Flexible across AI Stylist, Try-On, Pose, Model)",
          "No monthly credit expiration",
          "Includes standard Free Tier text allowances (50 text calls/mo)",
          "Includes Free Tier library & community allowances"
        ]
      },
      {
        id: "payg_popular",
        name: "Popular Pack",
        price: 21.67,
        image_credits: 25,
        price_per_image: 0.87,
        description: "Balanced credit pack for active creators.",
        included_features: [
          "25 Image Generation Credits (Flexible across all image tools)",
          "No monthly credit expiration",
          "Includes standard Free Tier text allowances",
          "Includes Free Tier library & community allowances"
        ]
      },
      {
        id: "payg_value",
        name: "Value Pack",
        price: 46.47,
        image_credits: 60,
        price_per_image: 0.77,
        description: "Lowest cost per image generation.",
        included_features: [
          "60 Image Generation Credits (Maximum flexibility)",
          "No monthly credit expiration",
          "Best rate per credit (0.77 DT / image equivalent)",
          "Includes standard Free Tier text allowances"
        ]
      }
    ]
  },
  b2b: {
    brand_tiers: [
      {
        id: "b2b_starter",
        name: "Starter",
        price: 0.0,
        billing_cycle: "monthly",
        catalog_cap: "100 items",
        bundled_accounts: "None",
        description: "Essential entry point for boutique clothing brands. 100% Free.",
        included_features: [
          "Up to 100 apparel items indexed in AI catalog",
          "Direct outfit link integration in Shop Brands results",
          "Basic engagement & product match analytics",
          "Standard email support",
          "No bundled consumer accounts included"
        ]
      },
      {
        id: "b2b_growth",
        name: "Growth",
        price: 199.0,
        billing_cycle: "monthly",
        catalog_cap: "1,000 items",
        bundled_accounts: "1x Style+ B2C Account included",
        description: "Designed for growing fashion lines expanding catalog visibility.",
        included_features: [
          "Up to 1,000 apparel items indexed in AI catalog",
          "1x Style+ B2C Consumer Account bundled (Free exposure included)",
          "Priority indexing in AI Stylist recommendations",
          "Advanced user demographic & trend analytics dashboard",
          "Priority email & ticket support"
        ]
      },
      {
        id: "b2b_partner",
        name: "Partner",
        price: 999.0,
        billing_cycle: "monthly",
        catalog_cap: "Uncapped",
        bundled_accounts: "2x Pro B2C Accounts included",
        description: "Enterprise-level partnership with custom integration and dedicated support.",
        included_features: [
          "Uncapped item catalog indexing",
          "2x Pro B2C Consumer Accounts bundled (Free total exposure included)",
          "Custom API & webhook integration for real-time inventory sync",
          "Dedicated account manager & 24/7 priority SLA support",
          "Real-time consumer style preference & competitive placement insights",
          "Featured placement in Community Monthly Contests"
        ]
      }
    ]
  },
  discounted_bundles: {
    notice: "Special discounted rate per month with smaller effective prices than standalone monthly rates",
    b2c_annual_bundles: [
      {
        id: "bundle_b2c_style_plus_annual",
        name: "Style+ Annual Pass",
        original_monthly_price: 45.99,
        effective_monthly_price: 36.99,
        annual_billing_total: 443.88,
        discount_percentage: 19.5,
        savings_per_year: 108.0,
        billing_cycle: "annually",
        description: "Save ~20% with annual billing on Style+.",
        included_features: [
          "All Style+ Tier features (70 Image Gens/mo, 2,000 Text calls/mo, 25 Saved Looks)",
          "Effective monthly rate of 36.99 DT (Save 108 DT/year)",
          "Early access to new AI styling feature betas",
          "Single annual payment of 443.88 DT"
        ]
      },
      {
        id: "bundle_b2c_pro_annual",
        name: "Pro Annual Pass",
        original_monthly_price: 79.99,
        effective_monthly_price: 63.99,
        annual_billing_total: 767.88,
        discount_percentage: 20.0,
        savings_per_year: 192.0,
        billing_cycle: "annually",
        description: "Save 20% with annual billing on Pro.",
        included_features: [
          "All Pro Tier features (150 Image Gens/mo, 4,000 Text calls/mo, 100 Saved Looks)",
          "Effective monthly rate of 63.99 DT (Save 192 DT/year)",
          "5x Monthly Community Contest publish allowance",
          "VIP fast-track generation speed & beta features",
          "Single annual payment of 767.88 DT"
        ]
      },
      {
        id: "bundle_b2c_creator_combo",
        name: "Pro Creator Combo (Quarterly)",
        original_quarterly_price: 239.97,
        discounted_quarterly_price: 199.0,
        effective_monthly_price: 66.33,
        billing_cycle: "quarterly",
        description: "Quarterly bundle providing Pro perks plus extra generation buffer.",
        included_features: [
          "Full Pro Tier monthly privileges",
          "25 Bonus PAYG Image Credits per quarter (never expire)",
          "Effective monthly rate of 66.33 DT (Save 40.97 DT per quarter)",
          "Exclusive Creator Profile Badge in Community feed"
        ]
      }
    ],
    b2b_annual_bundles: [
      {
        id: "bundle_b2b_starter_annual",
        name: "Starter Brand (Free Tier)",
        original_monthly_price: 0.0,
        effective_monthly_price: 0.0,
        annual_billing_total: 0.0,
        savings_per_year: 0.0,
        billing_cycle: "annually",
        description: "Free permanent tier for boutique brands starting on Maison Chromora.",
        included_features: [
          "All Starter B2B Tier features (100 item catalog cap)",
          "100% Free - No credit card required",
          "Direct outfit link integration in Shop Brands results",
          "Instant onboarding"
        ]
      },
      {
        id: "bundle_b2b_growth_annual",
        name: "Growth Brand Annual Pass",
        original_monthly_price: 199.0,
        effective_monthly_price: 159.0,
        annual_billing_total: 1908.0,
        savings_per_year: 480.0,
        billing_cycle: "annually",
        description: "Save over 480 DT per year on Growth tier.",
        included_features: [
          "All Growth B2B Tier features (1,000 item catalog cap + 1x Style+ account bundled)",
          "Effective monthly rate of 159.00 DT (Save 480 DT/year)",
          "Free quarterly catalog optimization consultation",
          "Billed annually at 1,908.00 DT"
        ]
      },
      {
        id: "bundle_b2b_partner_annual",
        name: "Partner Enterprise Annual Pass",
        original_monthly_price: 999.0,
        effective_monthly_price: 799.0,
        annual_billing_total: 9588.0,
        savings_per_year: 2400.0,
        billing_cycle: "annually",
        description: "Enterprise annual package with maximum pricing efficiency.",
        included_features: [
          "All Partner B2B Tier features (Uncapped catalog + 2x Pro accounts bundled)",
          "Effective monthly rate of 799.00 DT (Save 2,400 DT/year)",
          "Custom SLA agreement & dedicated technical engineer",
          "Quarterly fashion AI trend forecast report",
          "Billed annually at 9,588.00 DT"
        ]
      }
    ]
  }
};

export const PRICING_DATA = raw as unknown as PricingData;
