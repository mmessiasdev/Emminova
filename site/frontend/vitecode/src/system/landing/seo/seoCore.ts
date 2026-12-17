/**
 * Nucleo de SEO da landing (funcoes puras, sem DOM e sem aliases): usado no navegador
 * (seoRuntime.ts) e no build (seo.plugin.ts gera HTML por pagina, sitemap.xml e robots.txt).
 * Configuracao em values/data/seo.json. Documentacao: IMPROVEMENT_INDEX_SEARCH.md.
 */

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  priority?: number;
  changefreq?: string;
  structuredData?: ("organization" | "website" | "software")[];
  image?: string;
  noindex?: boolean;
  /** URL canônica quando a página também existe em outro endereço (ex.: landing do subdomínio -> rota no domínio principal). */
  canonical?: string;
}

export interface SeoOrganization {
  name: string;
  /** Idiomas do atendimento (padrao: derivado de `language`). */
  availableLanguage?: string[];
  legalName?: string;
  logo?: string;
  email?: string;
  telephone?: string;
  sameAs?: string[];
}

export interface SeoConfig {
  siteName: string;
  siteUrl: string;
  /** Pagina principal do site (Organization/WebSite.url). Padrao: primeira pagina de `pages`. */
  homePath?: string;
  /** Moeda padrao das ofertas (ISO 4217). Padrao: "BRL". */
  currency?: string;
  /** Categoria do produto no schema.org SoftwareApplication. */
  software?: { applicationCategory?: string; applicationSubCategory?: string; operatingSystem?: string };
  language: string;
  locale: string;
  themeColor?: string;
  defaultImage?: string;
  defaultImageAlt?: string;
  twitter?: string;
  organization: SeoOrganization;
  pages: SeoPage[];
  disallow?: string[];
}

/** Plano do pricing.json, usado nas ofertas do SoftwareApplication. */
export interface SeoPricing {
  name?: string;
  price?: string;
  period?: string;
  currency?: string;
}

const LANGUAGE_NAMES: Record<string, string> = { pt: "Portuguese", en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian" };

/** Pagina principal do site: `homePath` ou a primeira pagina configurada. */
export const homePathOf = (config: SeoConfig) => config.homePath || config.pages[0]?.path || "/";

export interface SeoTag {
  kind: "meta" | "link";
  /** Atributo que identifica a tag (name, property ou rel). */
  key: "name" | "property" | "rel";
  id: string;
  value: string;
}

/** URL canônica declarada no conteúdo da instância, sem barra no fim. */
export function resolveSiteUrl(config: SeoConfig, _ignoredEnvironmentUrl?: string): string {
  return config.siteUrl.trim().replace(/\/+$/, "");
}

export function absoluteUrl(siteUrl: string, pathOrUrl?: string): string {
  if (!pathOrUrl) return siteUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

const normalizePath = (path: string) => {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, "");
  return clean || "/";
};

/** Pagina configurada para a rota (ignora barra final, query e hash). */
export function findSeoPage(config: SeoConfig, path: string): SeoPage | undefined {
  const target = normalizePath(path);
  return config.pages.find((page) => normalizePath(page.path) === target);
}

/** Converte "R$ 199,90" / "1.299,90" / "199.90" em "199.90" (formato do schema.org). */
export function schemaPrice(price?: string): string | undefined {
  if (!price) return undefined;
  const digits = price.replace(/[^\d,.]/g, "");
  if (!digits) return undefined;
  const normalized = digits.includes(",") ? digits.replace(/\./g, "").replace(",", ".") : digits;
  const value = Number(normalized);
  return Number.isFinite(value) ? value.toFixed(2) : undefined;
}

/** Dados estruturados (schema.org) da pagina: Organization, WebSite e SoftwareApplication. */
export function structuredData(config: SeoConfig, page: SeoPage, siteUrl: string, pricing?: SeoPricing): object[] {
  const kinds = page.structuredData ?? ["organization"];
  const org = config.organization;
  const orgId = `${siteUrl}/#organization`;
  const home = absoluteUrl(siteUrl, homePathOf(config));
  const languages = org.availableLanguage?.length
    ? org.availableLanguage
    : [LANGUAGE_NAMES[config.language.slice(0, 2).toLowerCase()] ?? config.language];
  const items: object[] = [];

  if (kinds.includes("organization")) {
    items.push({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": orgId,
      name: org.name,
      ...(org.legalName ? { legalName: org.legalName } : {}),
      url: home,
      ...(org.logo ? { logo: absoluteUrl(siteUrl, org.logo) } : {}),
      ...(org.email || org.telephone
        ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            availableLanguage: languages,
            ...(org.email ? { email: org.email } : {}),
            ...(org.telephone ? { telephone: org.telephone } : {}),
          },
        }
        : {}),
      ...(org.sameAs?.length ? { sameAs: org.sameAs } : {}),
    });
  }

  if (kinds.includes("website")) {
    items.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: config.siteName,
      url: home,
      inLanguage: config.language,
      publisher: { "@id": orgId },
    });
  }

  if (kinds.includes("software")) {
    const price = schemaPrice(pricing?.price);
    items.push({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: config.siteName,
      applicationCategory: config.software?.applicationCategory || "BusinessApplication",
      ...(config.software?.applicationSubCategory ? { applicationSubCategory: config.software.applicationSubCategory } : {}),
      operatingSystem: config.software?.operatingSystem || "Web",
      description: page.description,
      url: absoluteUrl(siteUrl, page.canonical ?? page.path),
      ...(config.defaultImage ? { image: absoluteUrl(siteUrl, page.image ?? config.defaultImage) } : {}),
      publisher: { "@id": orgId },
      ...(price !== undefined
        ? {
          offers: {
            "@type": "Offer",
            price,
            priceCurrency: pricing?.currency || config.currency || "BRL",
            ...(pricing?.name ? { name: pricing.name } : {}),
            url: absoluteUrl(siteUrl, `${page.path}#pricing`),
            availability: "https://schema.org/InStock",
          },
        }
        : {}),
    });
  }
  return items;
}

/** Meta tags e links da pagina (titulo fica a parte). */
export function seoTags(config: SeoConfig, page: SeoPage, siteUrl: string): SeoTag[] {
  const url = absoluteUrl(siteUrl, page.canonical ?? page.path);
  const image = page.image ?? config.defaultImage;
  const tags: SeoTag[] = [
    { kind: "meta", key: "name", id: "description", value: page.description },
    { kind: "meta", key: "name", id: "robots", value: page.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large" },
    { kind: "link", key: "rel", id: "canonical", value: url },
    { kind: "meta", key: "property", id: "og:type", value: "website" },
    { kind: "meta", key: "property", id: "og:site_name", value: config.siteName },
    { kind: "meta", key: "property", id: "og:locale", value: config.locale },
    { kind: "meta", key: "property", id: "og:title", value: page.title },
    { kind: "meta", key: "property", id: "og:description", value: page.description },
    { kind: "meta", key: "property", id: "og:url", value: url },
    { kind: "meta", key: "name", id: "twitter:card", value: "summary_large_image" },
    { kind: "meta", key: "name", id: "twitter:title", value: page.title },
    { kind: "meta", key: "name", id: "twitter:description", value: page.description },
  ];
  if (page.keywords?.length) tags.push({ kind: "meta", key: "name", id: "keywords", value: page.keywords.join(", ") });
  if (image) {
    const imageUrl = absoluteUrl(siteUrl, image);
    tags.push({ kind: "meta", key: "property", id: "og:image", value: imageUrl });
    tags.push({ kind: "meta", key: "name", id: "twitter:image", value: imageUrl });
    if (config.defaultImageAlt) {
      tags.push({ kind: "meta", key: "property", id: "og:image:alt", value: config.defaultImageAlt });
      tags.push({ kind: "meta", key: "name", id: "twitter:image:alt", value: config.defaultImageAlt });
    }
  }
  if (config.twitter) tags.push({ kind: "meta", key: "name", id: "twitter:site", value: config.twitter });
  return tags;
}

export const escapeHtml = (value: string) => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

/** JSON-LD seguro dentro de <script> (nao deixa fechar a tag). */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

/** HTML do <head> da pagina (usado no build). */
export function headHtml(config: SeoConfig, page: SeoPage, siteUrl: string, pricing?: SeoPricing): string {
  const tags = seoTags(config, page, siteUrl).map((tag) => (tag.kind === "link"
    ? `<link rel="${tag.id}" href="${escapeHtml(tag.value)}" data-seo>`
    : `<meta ${tag.key}="${tag.id}" content="${escapeHtml(tag.value)}" data-seo>`));
  const data = structuredData(config, page, siteUrl, pricing)
    .map((item) => `<script type="application/ld+json" data-seo-jsonld>${jsonLd(item)}</script>`);
  return [`<title>${escapeHtml(page.title)}</title>`, ...tags, ...data].join("\n    ");
}

export function sitemapXml(config: SeoConfig, siteUrl: string, lastmod: string): string {
  const urls = config.pages
    .filter((page) => !page.noindex && (!page.canonical || absoluteUrl(siteUrl, page.canonical).startsWith(`${siteUrl}/`)))
    .map((page) => [
      "  <url>",
      `    <loc>${escapeHtml(absoluteUrl(siteUrl, page.path))}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      page.changefreq ? `    <changefreq>${page.changefreq}</changefreq>` : "",
      page.priority !== undefined ? `    <priority>${page.priority.toFixed(1)}</priority>` : "",
      "  </url>",
    ].filter(Boolean).join("\n"));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export function robotsTxt(config: SeoConfig, siteUrl: string, withSitemap = true): string {
  const disallow = (config.disallow ?? []).map((path) => `Disallow: ${path}`);
  return ["User-agent: *", "Allow: /", ...disallow, "", ...(withSitemap ? [`Sitemap: ${siteUrl}/sitemap.xml`, ""] : [])].join("\n");
}
