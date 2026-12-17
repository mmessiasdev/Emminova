import aboutUsData from "@values/data/aboutus.json";
import benefitsData from "@values/data/benefits.json";
import ctaData from "@values/data/cta.json";
import downloadData from "@values/data/download.json";
import faqData from "@values/data/faq.json";
import footerData from "@values/data/footer.json";
import headerData from "@values/data/header.json";
import heroData from "@values/data/hero.json";
import howItWorksData from "@values/data/how-it-works.json";
import landingData from "@values/data/landing.json";
import pricingData from "@values/data/pricing.json";
import productsData from "@values/data/products.json";
import showcaseData from "@values/data/showcase.json";
import socialProofData from "@values/data/social-proof.json";
import solutionVideoData from "@values/data/solution-video.json";
import techFeaturesData from "@values/data/tech-features.json";
import testimonialsData from "@values/data/testimonials.json";

import { branding } from "@values/config/branding";
import { rewriteLandingAuthLinks } from "@/values/landing/registrationRouting";
import { loadedLandingSegment } from "@/values/landing/landingData";

import {
  motionIntensitySchema,
  rawLandingConfigurationSchema,
  sectionIdSchema,
  themeIdSchema,
} from "./landingSchemas";
import {
  sectionIds,
  type LandingAction,
  type LandingConfiguration,
  type LandingContent,
  type LandingItem,
  type LandingMedia,
  type LandingHotspot,
  type LandingFloatingImage,
  type LandingPricingPlan,
  type LandingStat,
  type LandingSection,
  type LandingSideImage,
  type SectionId,
} from "./landingTypes";

const isVideoUrl = (url: string) => /\.(mp4|webm|ogg|mov)(?:[?#]|$)/i.test(url);

const media = (url: unknown, alt: unknown): LandingMedia | undefined => {
  if (typeof url !== "string" || !url.trim()) return undefined;
  return {
    url: url.trim(),
    type: isVideoUrl(url) ? "video" : "image",
    alt: typeof alt === "string" ? alt.trim() : "",
  };
};

const actionKind = (target: string, explicit?: string): LandingAction["kind"] => {
  if (explicit === "scroll" || explicit === "href" || explicit === "navigate") return explicit;
  if (target.startsWith("#") || target.startsWith("/#")) return "scroll";
  if (/^(https?:|mailto:|tel:)/i.test(target)) return "href";
  return "navigate";
};

const resolvedAuthTarget = (target: string): string => {
  const segment = loadedLandingSegment;
  const resolved = rewriteLandingAuthLinks(target, segment, false, branding.url_landing_types, Boolean(segment));
  return typeof resolved === "string" ? resolved : target;
};

const action = (
  label: unknown,
  target: unknown,
  variant: LandingAction["variant"],
  explicitKind?: string,
  blank?: boolean,
): LandingAction | undefined => {
  if (typeof label !== "string" || !label.trim() || typeof target !== "string" || !target.trim()) {
    return undefined;
  }
  const resolved = resolvedAuthTarget(target.trim());
  return {
    label: label.trim(),
    target: resolved,
    kind: actionKind(resolved, explicitKind),
    variant,
    blank,
  };
};

const item = (raw: Record<string, any>, index: number): LandingItem => {
  const primaryMedia = media(raw.image ?? raw.logo, raw.imageAlt ?? raw.name ?? raw.title);
  const primaryAction = action(
    raw.action?.label,
    raw.action?.target ?? raw.link,
    "secondary",
  );
  return {
    id: String(raw.id ?? raw.number ?? index + 1),
    title: raw.title ?? raw.name,
    description: raw.description,
    eyebrow: raw.eyebrow,
    label: raw.label,
    icon: raw.icon,
    value: raw.value,
    quote: raw.quote,
    name: raw.name,
    role: raw.role,
    company: raw.company,
    tags: Array.isArray(raw.tags) ? [...raw.tags] : undefined,
    wide: Boolean(raw.wide),
    media: primaryMedia ? { primary: primaryMedia } : undefined,
    actions: primaryAction ? [primaryAction] : undefined,
    metadata: {
      imagePosition: raw.imagePos,
      width: raw.width,
      dashboardImage: raw.dashboard_image,
    },
  };
};

const section = (
  id: SectionId,
  raw: Record<string, any>,
  overrides: Partial<LandingSection> = {},
): LandingSection => ({
  id,
  enabled: typeof raw.enabled === "boolean" ? raw.enabled : undefined,
  eyebrow: raw.eyebrow ?? raw.subtitle ?? raw.label,
  title: raw.title,
  description: raw.description,
  highlight: raw.highlight,
  items: (raw.items ?? raw.steps ?? []).map((entry: Record<string, any>, index: number) => item(entry, index)),
  actions: {},
  media: {},
  ...overrides,
});

const DEFAULT_SIDE_IMAGE_SLIDE_DURATION_MS = 6_000;
const MIN_SIDE_IMAGE_SLIDE_DURATION_MS = 1_500;
const MAX_SIDE_IMAGE_SLIDE_DURATION_MS = 60_000;

const percent = (value: unknown) => {
  const number = typeof value === "string" ? Number(value.replace("%", "").trim()) : Number(value);
  return Number.isFinite(number) ? Math.min(100, Math.max(0, number)) : null;
};

/**
 * `side_image` do hero.json: imagem ao lado dos textos com passos numerados por cima.
 * Passo sem descricao ou sem coordenada valida e ignorado; coordenadas fora de 0-100 sao
 * limitadas. A numeracao segue a ordem do JSON.
 */
export function parseSideImage(raw: unknown): LandingSideImage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const value = raw as Record<string, unknown>;
  const parseSlide = (entry: unknown) => {
    if (!entry || typeof entry !== "object") return undefined;
    const slide = entry as Record<string, unknown>;
    const image = media(slide.url, slide.alt);
    if (!image) return undefined;

    const steps: LandingHotspot[] = [];
    for (const item of Array.isArray(slide.steps) ? slide.steps : []) {
      if (!item || typeof item !== "object") continue;
      const step = item as Record<string, unknown>;
      const x = percent(step.x);
      const y = percent(step.y);
      const description = typeof step.description === "string" ? step.description.trim() : "";
      if (x === null || y === null || !description) continue;
      steps.push({
        id: `hotspot-${steps.length + 1}`,
        number: steps.length + 1,
        x,
        y,
        title: typeof step.title === "string" && step.title.trim() ? step.title.trim() : undefined,
        description,
      });
    }

    return {
      media: image,
      caption: typeof slide.caption === "string" && slide.caption.trim() ? slide.caption.trim() : undefined,
      steps,
    };
  };

  const slides = (Array.isArray(value.slides) ? value.slides : [value])
    .map(parseSlide)
    .filter((slide): slide is NonNullable<typeof slide> => Boolean(slide));
  if (!slides.length) return undefined;

  const limit = (raw: unknown, min: number, max: number) => {
    const number = Number(raw);
    return raw === undefined || raw === null || raw === "" || !Number.isFinite(number)
      ? undefined
      : Math.min(max, Math.max(min, Math.round(number)));
  };
  const slideDuration = Number(value.slide_duration_ms);
  const slideDurationMs = !Number.isFinite(slideDuration) || slideDuration <= 0
    ? DEFAULT_SIDE_IMAGE_SLIDE_DURATION_MS
    : Math.min(
      MAX_SIDE_IMAGE_SLIDE_DURATION_MS,
      Math.max(MIN_SIDE_IMAGE_SLIDE_DURATION_MS, Math.round(slideDuration)),
    );
  return {
    ...slides[0],
    slides,
    slideDurationMs,
    maxHeight: limit(value.max_height, 200, 1200),
    radius: limit(value.radius, 0, 60),
    fullscreen: value.fullscreen !== false,
  };
}

const MAX_FAQ_ITEMS = 30;

/**
 * Itens do faq.json (`question` + `answer`). Pergunta ou resposta vazia e ignorada;
 * a lista e limitada a MAX_FAQ_ITEMS.
 */
export function parseFaqItems(raw: unknown): LandingItem[] {
  const items: LandingItem[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (items.length >= MAX_FAQ_ITEMS || !entry || typeof entry !== "object") continue;
    const value = entry as Record<string, unknown>;
    const question = typeof value.question === "string" ? value.question.trim() : "";
    const answer = typeof value.answer === "string" ? value.answer.trim() : "";
    if (!question || !answer) continue;
    items.push({ id: `faq-${items.length + 1}`, title: question, description: answer });
  }
  return items;
}

/**
 * Opacidade (0 a 1) a partir de `0.6`, `"0.6"`, `60` ou `"60%"`. Valores acima de 1 sao lidos
 * como porcentagem; fora de 0-100% sao limitados. Vazio/invalido = undefined (padrao do tema).
 */
export function parseOpacity(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const percent = typeof raw === "string" && raw.trim().endsWith("%");
  const number = Number(typeof raw === "string" ? raw.replace("%", "").trim() : raw);
  if (!Number.isFinite(number)) return undefined;
  const value = percent || number > 1 ? number / 100 : number;
  return Math.min(1, Math.max(0, value));
}

const MAX_FLOATING_IMAGES = 12;

const bounded = (value: unknown, min: number, max: number) => {
  const number = typeof value === "string" ? Number(value.replace("%", "").trim()) : Number(value);
  return value === undefined || value === null || value === "" || !Number.isFinite(number)
    ? undefined
    : Math.min(max, Math.max(min, number));
};

/**
 * `floating_images` do hero.json: imagens que flutuam no fundo do hero no lugar das formas
 * do tema. Aceita so a URL (string) ou um objeto com `url` e ajustes opcionais
 * (`x`, `y` em %, `size` 24-480 px, `blur` 0-24 px, `rotate` -180 a 180 graus).
 */
export function parseFloatingImages(raw: unknown): LandingFloatingImage[] {
  const images: LandingFloatingImage[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (images.length >= MAX_FLOATING_IMAGES) break;
    const value = typeof entry === "string" ? { url: entry } : entry && typeof entry === "object" ? entry as Record<string, unknown> : null;
    const url = typeof value?.url === "string" ? value.url.trim() : "";
    if (!value || !url) continue;
    images.push({
      url,
      alt: typeof value.alt === "string" ? value.alt.trim() : "",
      x: bounded(value.x, 0, 100),
      y: bounded(value.y, 0, 100),
      size: bounded(value.size, 24, 480),
      blur: bounded(value.blur, 0, 24),
      rotate: bounded(value.rotate, -180, 180),
    });
  }
  return images;
}

const trimmed = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** `stats` do tech-features.json; entrada sem valor ou rotulo e ignorada. */
export function parseStats(raw: unknown): LandingStat[] {
  return (Array.isArray(raw) ? raw : [])
    .map((entry) => ({ value: trimmed(entry?.value), label: trimmed(entry?.label) }))
    .filter((stat) => stat.value && stat.label);
}

/** `plan` do pricing.json; sem nome ou preco nao ha plano (a secao some). */
export function parsePricingPlan(raw: unknown): LandingPricingPlan | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const value = raw as Record<string, unknown>;
  const name = trimmed(value.name);
  const price = trimmed(value.price ?? value.monthlyPrice);
  if (!name || !price) return undefined;
  return {
    name,
    price,
    currency: trimmed(value.currency).toUpperCase() || "BRL",
    currencySymbol: trimmed(value.currency_symbol) || "R$",
    badge: trimmed(value.badge) || undefined,
    description: trimmed(value.description) || undefined,
    period: trimmed(value.period ?? value.monthlyPeriod) || undefined,
    note: trimmed(value.note) || undefined,
  };
}

/** Aceita o contrato legado `plan` e a colecao atual `plans` do pricing.json. */
function selectedPricingPlan(raw: Record<string, unknown>) {
  if (raw.plan && typeof raw.plan === "object") return raw.plan as Record<string, unknown>;
  const plans = Array.isArray(raw.plans) ? raw.plans.filter((plan): plan is Record<string, unknown> => Boolean(plan) && typeof plan === "object") : [];
  return plans.find((plan) => plan.highlighted === true) ?? plans[0];
}

export function parseLandingConfiguration(raw: unknown): LandingConfiguration {
  const parsed = rawLandingConfigurationSchema.safeParse(raw);
  const value = parsed.success ? parsed.data : {};
  const parsedTheme = themeIdSchema.safeParse(value.theme);
  const theme = parsedTheme.success ? parsedTheme.data : "theme1";

  const uniqueOrder: SectionId[] = [];
  for (const candidate of value.sections?.order ?? []) {
    const result = sectionIdSchema.safeParse(candidate);
    if (result.success && !uniqueOrder.includes(result.data)) uniqueOrder.push(result.data);
  }
  if (!uniqueOrder.includes("hero")) uniqueOrder.unshift("hero");

  const enabled = Object.fromEntries(sectionIds.map((id) => [id, false])) as Record<SectionId, boolean>;
  for (const id of sectionIds) {
    const candidate = value.sections?.enabled?.[id];
    enabled[id] = typeof candidate === "boolean" ? candidate : uniqueOrder.includes(id);
  }
  enabled.hero = true;

  const parsedIntensity = motionIntensitySchema.safeParse(value.motion?.intensity);
  const mediaWidth = value.media?.resolution?.width;
  const mediaHeight = value.media?.resolution?.height;
  const mediaFit = value.media?.fit;
  const path = typeof value.path === "string" && value.path.trim().startsWith("/") ? value.path.trim() : "/landing";
  const configuredFontFamily = value["font-family"];
  const fontFamily = typeof configuredFontFamily === "string" && configuredFontFamily.trim()
    ? configuredFontFamily.trim()
    : "Plus Jakarta Sans";
  return {
    theme,
    path,
    fontFamily,
    sections: { order: uniqueOrder, enabled },
    motion: {
      enabled: typeof value.motion?.enabled === "boolean" ? value.motion.enabled : true,
      intensity: parsedIntensity.success ? parsedIntensity.data : "medium",
    },
    media: {
      resolution: {
        width: typeof mediaWidth === "number" && Number.isInteger(mediaWidth) && mediaWidth > 0 ? mediaWidth : 1920,
        height: typeof mediaHeight === "number" && Number.isInteger(mediaHeight) && mediaHeight > 0 ? mediaHeight : 1080,
      },
      fit: mediaFit === "contain" ? "contain" : "cover",
    },
  };
}

function resolvedHeaderData(): typeof headerData {
  // Segmento pelo dominio ou pela rota no dominio principal (ex.: /energy).
  const segment = loadedLandingSegment;
  return rewriteLandingAuthLinks(headerData, segment, true, branding.url_landing_types, Boolean(segment)) as typeof headerData;
}

export function buildLandingContent(): LandingContent {
  const header = resolvedHeaderData();
  // Fundo do hero: imagem ou video (mp4/webm). `video_poster` (opcional) e a imagem mostrada
  // antes do video carregar e no lugar dele no mobile/movimento reduzido.
  const heroPoster = (heroData as { video_poster?: string }).video_poster?.trim();
  const heroAlt = (heroData as { media_alt?: string }).media_alt;
  const heroBase = media(heroData.video_url, heroAlt);
  const heroPrimary = heroBase && heroBase.type === "video" && heroPoster ? { ...heroBase, poster: heroPoster } : heroBase;
  const heroGallery = heroData.bg_images
    .map((url) => media(url, heroAlt))
    .filter((entry): entry is LandingMedia => Boolean(entry));
  const testimonialItems = testimonialsData.items.map((entry, index) => item(entry, index));
  const pricingPlan = selectedPricingPlan(pricingData as Record<string, unknown>);
  const pricingFooterLink = (pricingData as { footer_link?: string }).footer_link;
  const downloadActions = downloadData as { cta_primary?: { text?: string; link?: string }; cta_secondary?: { text?: string; link?: string } };
  if (testimonialsData.highlight) {
    testimonialItems.push(item({ id: "highlight", ...testimonialsData.highlight }, testimonialItems.length));
  }

  return {
    header: {
      showChangeTheme: (header as { showChangeTheme?: boolean }).showChangeTheme !== false,
      navLinks: header.navLinks
        .map((entry) => action(entry.label, entry.href, "ghost"))
        .filter((entry): entry is LandingAction => Boolean(entry)),
      actions: {
        primary: action(header.ctaButtons.primary.label, header.ctaButtons.primary.path, "primary"),
        secondary: action(header.ctaButtons.secondary.label, header.ctaButtons.secondary.path, "secondary"),
      },
    },
    hero: section("hero", heroData, {
      actions: {
        primary: action(heroData.cta_primary.text, heroData.cta_primary.link, "primary"),
        secondary: action(heroData.cta_secondary.text, heroData.cta_secondary.link, "secondary"),
      },
      media: { primary: heroPrimary, gallery: heroGallery },
      sideImage: parseSideImage((heroData as { side_image?: unknown }).side_image),
      metadata: {
        textAlign: heroData.text_align,
        // Palavras que se alternam no trecho destacado do titulo (temas que suportam).
        // Imagens no fundo do hero no lugar das formas flutuantes (temas que suportam).
        floatingImages: parseFloatingImages((heroData as { floating_images?: unknown }).floating_images),
        // Opacidade da camada (degrade/sombra) por cima do wallpaper do hero (temas com wallpaper).
        wallpaperOverlayOpacity: parseOpacity((heroData as { wallpaper_overlay_opacity?: unknown }).wallpaper_overlay_opacity),
        rotatingWords: ((heroData as { rotating_words?: unknown }).rotating_words as unknown[] | undefined ?? [])
          .filter((word): word is string => typeof word === "string" && Boolean(word.trim()))
          .map((word) => word.trim()),
      },
    }),
    solutionVideo: section("solutionVideo", solutionVideoData, {
      media: { primary: media(solutionVideoData.videoUrl, solutionVideoData.videoTitle) },
    }),
    socialProof: section("socialProof", socialProofData, {
      items: socialProofData.companies.map((entry, index) => item({ id: index + 1, title: entry.name, ...entry }, index)),
    }),
    products: section("products", productsData, {
      items: productsData.items.map((entry, index) => item(entry, index)),
      metadata: { fixed: productsData.fixed !== false },
    }),
    showcase: section("showcase", showcaseData),
    howItWorks: section("howItWorks", howItWorksData),
    techFeatures: section("techFeatures", techFeaturesData, {
      metadata: { stats: parseStats(techFeaturesData.stats) },
    }),
    download: section("download", downloadData, {
      actions: {
        primary: action(downloadActions.cta_primary?.text, downloadActions.cta_primary?.link, "primary"),
        secondary: action(downloadActions.cta_secondary?.text, downloadActions.cta_secondary?.link, "secondary"),
      },
    }),
    benefits: section("benefits", benefitsData),
    testimonials: section("testimonials", testimonialsData, { items: testimonialItems }),
    pricing: section("pricing", pricingData, {
      items: ((pricingPlan?.features ?? pricingPlan?.benefits ?? []) as unknown[])
        .map((feature) => trimmed(feature))
        .filter(Boolean)
        .map((feature, index) => ({ id: `feature-${index + 1}`, title: feature })),
      actions: {
        primary: action(pricingPlan?.cta, pricingPlan?.cta_link ?? "/register", "primary"),
        secondary: action(pricingData.footer_cta, pricingFooterLink ?? "/contact/demo", "ghost"),
      },
      metadata: {
        plan: parsePricingPlan(pricingPlan),
        footerNote: trimmed(pricingData.footer_note) || undefined,
      },
    }),
    aboutUs: section("aboutUs", aboutUsData, {
      media: { primary: media(aboutUsData.image, aboutUsData.imageAlt) },
      actions: {
        primary: action(aboutUsData.socialLinks[0]?.label, aboutUsData.socialLinks[0]?.url, "secondary"),
      },
      metadata: { socialLinks: aboutUsData.socialLinks },
    }),
    faq: section("faq", faqData, {
      items: parseFaqItems(faqData.items),
      actions: { primary: action(faqData.cta?.text, faqData.cta?.link, "secondary") },
    }),
    cta: section("cta", ctaData, {
      actions: {
        primary: action(ctaData.cta_primary.text, ctaData.cta_primary.link, "primary"),
        secondary: action(ctaData.cta_secondary.text, ctaData.cta_secondary.link, "secondary"),
      },
    }),
    footer: {
      columns: footerData.columns.map((column) => ({
        title: column.title,
        links: column.links
          .map((entry) => action(entry.label, entry.target, "ghost", entry.type, entry.blank))
          .filter((entry): entry is LandingAction => Boolean(entry)),
      })),
      copyright: footerData.bottom.copyright,
      links: footerData.bottom.links
        .map((entry) => action(entry.label, entry.target, "ghost", entry.type))
        .filter((entry): entry is LandingAction => Boolean(entry)),
    },
  };
}

export const landingConfiguration = Object.freeze(parseLandingConfiguration(landingData));
export const landingContent = Object.freeze(buildLandingContent());
