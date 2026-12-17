export const themeIds = ["theme1", "theme2", "theme3", "theme4", "theme5", "theme6"] as const;
export type ThemeId = (typeof themeIds)[number];

export const sectionIds = [
  "hero",
  "solutionVideo",
  "socialProof",
  "products",
  "showcase",
  "howItWorks",
  "techFeatures",
  "download",
  "benefits",
  "testimonials",
  "pricing",
  "aboutUs",
  "faq",
  "cta",
] as const;
export type SectionId = (typeof sectionIds)[number];
export type MotionIntensity = "low" | "medium" | "high";
export type LandingMediaFit = "cover" | "contain";

export interface LandingAction {
  label: string;
  target: string;
  kind: "navigate" | "href" | "scroll";
  variant?: "primary" | "secondary" | "ghost";
  blank?: boolean;
}

export interface LandingMedia {
  url: string;
  type: "image" | "video";
  alt: string;
  poster?: string;
}

export interface LandingMediaGroup {
  primary?: LandingMedia;
  gallery?: LandingMedia[];
}

export interface LandingItem {
  id: string;
  title?: string;
  description?: string;
  eyebrow?: string;
  label?: string;
  icon?: string;
  value?: string;
  quote?: string;
  name?: string;
  role?: string;
  company?: string;
  tags?: string[];
  wide?: boolean;
  media?: LandingMediaGroup;
  actions?: LandingAction[];
  metadata?: Record<string, unknown>;
}

/** Passo marcado sobre a imagem lateral do hero. `x`/`y` em % da largura/altura da imagem. */
export interface LandingHotspot {
  id: string;
  number: number;
  x: number;
  y: number;
  title?: string;
  description: string;
}

/** Um slide da imagem lateral do hero, com passos numerados por cima. */
export interface LandingSideImageSlide {
  media: LandingMedia;
  caption?: string;
  steps: LandingHotspot[];
}

/** Imagem lateral do hero, configurável como carrossel. */
export interface LandingSideImage extends LandingSideImageSlide {
  /** Coleção de slides; o formato legado gera uma coleção com um único item. */
  slides: LandingSideImageSlide[];
  /** Intervalo de avanço automático em milissegundos. */
  slideDurationMs: number;
  /** Altura maxima em px (`max_height`); a largura segue a proporcao da imagem. */
  maxHeight?: number;
  /** Arredondamento dos cantos em px (`radius`). */
  radius?: number;
  /** Botao de tela cheia (`fullscreen`, padrao ligado). */
  fullscreen: boolean;
}

export interface LandingSection<TItem = LandingItem> {
  id: SectionId;
  enabled?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
  highlight?: string;
  items: TItem[];
  actions: Record<string, LandingAction | undefined>;
  media: LandingMediaGroup;
  /** So no hero: imagem lateral com passos (`side_image` no hero.json). */
  sideImage?: LandingSideImage;
  metadata?: Record<string, unknown>;
}

/**
 * Imagem que flutua no fundo do hero (temas com formas flutuantes, ex.: theme4).
 * `x`/`y` em % da area do hero; `size` em px; `blur` em px; `rotate` em graus.
 * Campos ausentes usam a posicao padrao do tema para aquele indice.
 */
export interface LandingFloatingImage {
  url: string;
  alt: string;
  x?: number;
  y?: number;
  size?: number;
  blur?: number;
  rotate?: number;
}

export interface LandingStat {
  value: string;
  label: string;
}

export interface LandingPricingPlan {
  name: string;
  badge?: string;
  description?: string;
  price: string;
  /** Codigo ISO da moeda (ex.: "BRL", "USD"), usado nos dados estruturados. */
  currency: string;
  /** Simbolo exibido antes do preco (ex.: "R$", "$"). */
  currencySymbol: string;
  period?: string;
  note?: string;
}

export interface LandingHeaderContent {
  navLinks: LandingAction[];
  /** Mostra o botão que alterna entre tema claro e escuro (`header.json` → `showChangeTheme`; padrão: mostrar). */
  showChangeTheme: boolean;
  actions: Record<"primary" | "secondary", LandingAction | undefined>;
}

export interface LandingFooterColumn {
  title: string;
  links: LandingAction[];
}

export interface LandingFooterContent {
  columns: LandingFooterColumn[];
  copyright: string;
  links: LandingAction[];
}

export interface LandingContent {
  header: LandingHeaderContent;
  hero: LandingSection;
  solutionVideo: LandingSection;
  socialProof: LandingSection;
  products: LandingSection;
  /** Telas da plataforma em linhas alternadas (imagem + texto). */
  showcase: LandingSection;
  howItWorks: LandingSection;
  /** Grade de recursos com icone + numeros de destaque (`metadata.stats`). */
  techFeatures: LandingSection;
  download: LandingSection;
  benefits: LandingSection;
  testimonials: LandingSection;
  /** Plano (`metadata.plan`); `items` = recursos incluidos. */
  pricing: LandingSection;
  aboutUs: LandingSection;
  /** Perguntas frequentes: `title` = pergunta, `description` = resposta. */
  faq: LandingSection;
  cta: LandingSection;
  footer: LandingFooterContent;
}

export interface LandingConfiguration {
  theme: ThemeId;
  /** Rota onde a landing esta (`path` no landing.json, padrao "/landing"). */
  path: string;
  /** Familia tipografica unica de todos os temas (`font-family` no landing.json). */
  fontFamily: string;
  sections: {
    order: SectionId[];
    enabled: Record<SectionId, boolean>;
  };
  motion: {
    enabled: boolean;
    intensity: MotionIntensity;
  };
  media: {
    resolution: {
      width: number;
      height: number;
    };
    fit: LandingMediaFit;
  };
}
