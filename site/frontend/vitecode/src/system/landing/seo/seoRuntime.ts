import seoData from "@values/data/seo.json";
import pricingData from "@values/data/pricing.json";
import { branding } from "@values/config/branding";
import { loadedLandingSegment } from "@values/landing/landingData";
import {
  findSeoPage,
  jsonLd,
  resolveSiteUrl,
  seoTags,
  structuredData,
  type SeoConfig,
  type SeoPage,
} from "./seoCore";

/**
 * SEO no navegador: ao abrir uma pagina publica (/landing, /help, /contact...), aplica o
 * titulo, a descricao, a URL canonica, Open Graph/Twitter e os dados estruturados do
 * seo.json. O build (seo.plugin.ts) ja entrega esse mesmo <head> no HTML de cada pagina;
 * aqui ele e mantido correto na navegacao interna (sem recarregar).
 */

export const seoConfig = seoData as SeoConfig;
export const siteUrl = resolveSiteUrl(seoConfig);

const pricing = {
  name: (pricingData as { plan?: { name?: string } }).plan?.name,
  price: (pricingData as { plan?: { price?: string } }).plan?.price,
  period: (pricingData as { plan?: { period?: string } }).plan?.period,
  currency: (pricingData as { plan?: { currency?: string } }).plan?.currency,
};

/** A rota tem SEO proprio no seo.json? (o App nao sobrescreve o titulo dessas paginas) */
export const hasSeoPage = (path: string) => Boolean(findSeoPage(seoConfig, path));

function upsertTag(doc: Document, kind: "meta" | "link", key: string, id: string, value: string) {
  const selector = kind === "link" ? `link[rel="${id}"]` : `meta[${key}="${id}"]`;
  let element = doc.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
  if (!element) {
    element = doc.createElement(kind);
    if (kind === "link") (element as HTMLLinkElement).rel = id;
    else element.setAttribute(key, id);
    element.setAttribute("data-seo", "");
    doc.head.appendChild(element);
  }
  if (kind === "link") (element as HTMLLinkElement).href = value;
  else (element as HTMLMetaElement).content = value;
}

export function applySeo(page: SeoPage, doc: Document = document) {
  doc.title = page.title;
  doc.documentElement.lang = seoConfig.language;
  seoTags(seoConfig, page, siteUrl).forEach((tag) => upsertTag(doc, tag.kind, tag.key, tag.id, tag.value));
  // Dados estruturados da pagina: substitui os anteriores (sem duplicar ao navegar).
  doc.head.querySelectorAll("script[data-seo-jsonld]").forEach((node) => node.remove());
  structuredData(seoConfig, page, siteUrl, pricing).forEach((item) => {
    const script = doc.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-seo-jsonld", "");
    script.textContent = jsonLd(item);
    doc.head.appendChild(script);
  });
}

/**
 * Remove as tags de SEO de pagina publica (ao sair dela para o app ou uma loja), para que
 * canonical/descricao da landing nao fiquem em outras rotas.
 */
export function clearSeo(doc: Document = document) {
  doc.head.querySelectorAll("[data-seo], script[data-seo-jsonld]").forEach((node) => node.remove());
}

/** SEO da rota: aplica o do seo.json ou limpa (rotas fora do seo.json). Retorna se aplicou. */
export function syncSeo(path: string, doc: Document = document): boolean {
  // No domínio principal a landing do segmento fica na rota dele (ex.: /tv-corporativa), mas o
  // seo.json do segmento a descreve como "/".
  const segmentRoute = loadedLandingSegment ? branding.url_landing_types[loadedLandingSegment as keyof typeof branding.url_landing_types]?.route : undefined;
  const isSegmentRoute = Boolean(segmentRoute) && path.split(/[?#]/)[0].replace(/\/+$/, "") === segmentRoute;
  const page = findSeoPage(seoConfig, isSegmentRoute ? "/" : path);
  if (page) {
    applySeo(page, doc);
    return true;
  }
  clearSeo(doc);
  return false;
}
