import { describe, expect, it } from "vitest";
import seoData from "@values/data/seo.json";
import landingData from "@values/data/landing.json";
import faqData from "@values/data/faq.json";
import heroData from "@values/data/hero.json";
import pricingData from "@values/data/pricing.json";
import {
  absoluteUrl,
  findSeoPage,
  headHtml,
  resolveSiteUrl,
  robotsTxt,
  schemaPrice,
  sitemapXml,
  structuredData,
  type SeoConfig,
} from "./seoCore";
import { buildSnapshot, plain, SNAPSHOT_STYLE } from "./seoSnapshot";
import { outputFileFor, renderPageHtml } from "../../../../seo.plugin";
import { clearSeo, syncSeo } from "./seoRuntime";

const seo = seoData as SeoConfig;
const site = resolveSiteUrl(seo);
const landing = findSeoPage(seo, (landingData as { path?: string }).path ?? "/")!;

describe("SEO - configuracao (seo.json)", () => {
  it("tem titulo e descricao em tamanho bom para o Google em todas as paginas", () => {
    for (const page of seo.pages) {
      expect(page.title.length, page.path).toBeGreaterThan(10);
      expect(page.title.length, page.path).toBeLessThanOrEqual(80);
      expect(page.description.length, page.path).toBeGreaterThanOrEqual(70);
      expect(page.description.length, page.path).toBeLessThanOrEqual(170);
    }
  });

  it("a landing fica na raiz (rota do App)", () => {
    expect(landing.path).toBe((landingData as { path?: string }).path ?? "/");
    expect(findSeoPage(seo, "/?utm=x")).toBe(landing);
    expect(findSeoPage(seo, "/dashboard")).toBeUndefined();
  });

  it("normaliza a URL configurada no conteúdo, sem depender do ambiente", () => {
    expect(resolveSiteUrl({ ...seo, siteUrl: "https://exemplo.com/" })).toBe("https://exemplo.com");
    expect(resolveSiteUrl({ ...seo, siteUrl: "https://exemplo.com/" }, "https://nao-deve-ser-usada.com"))
      .toBe("https://exemplo.com");
    expect(resolveSiteUrl(seo, "")).toBe(seo.siteUrl.replace(/\/+$/, ""));
    expect(absoluteUrl("https://a.com", "/x")).toBe("https://a.com/x");
    expect(absoluteUrl("https://a.com", "https://cdn.com/i.png")).toBe("https://cdn.com/i.png");
  });
});

describe("SEO - dados estruturados", () => {
  it("landing gera Organization, WebSite e SoftwareApplication com oferta em BRL", () => {
    const items = structuredData(seo, landing, site, { name: "Start", price: "199,90" }) as Record<string, any>[];
    expect(items.map((item) => item["@type"])).toEqual(["Organization", "WebSite", "SoftwareApplication"]);
    expect(items[2].offers).toMatchObject({ price: "199.90", priceCurrency: "BRL" });
    expect(items[0].logo).toMatch(/^https?:\/\//);
  });

  it("converte precos brasileiros", () => {
    expect(schemaPrice("R$ 1.299,90")).toBe("1299.90");
    expect(schemaPrice("00,00")).toBe("0.00");
    expect(schemaPrice("")).toBeUndefined();
  });

  it("o <head> gerado tem canonical absoluta, Open Graph e JSON-LD seguro", () => {
    const head = headHtml(seo, landing, site);
    expect(head).toContain(`<link rel="canonical" href="${site}${landing.path}" data-seo>`);
    expect(head).toContain('property="og:image"');
    expect(head).toContain("application/ld+json");
    expect(head).not.toMatch(/<\/script><script>alert/);
  });
});

describe("SEO - sitemap e robots", () => {
  it("sitemap lista as paginas publicas com URL absoluta", () => {
    const xml = sitemapXml(seo, site, "2026-10-22");
    for (const page of seo.pages) expect(xml).toContain(`<loc>${site}${page.path}</loc>`);
    expect(xml).toContain("<lastmod>2026-10-22</lastmod>");
  });

  it("robots libera o site, bloqueia o painel e aponta o sitemap", () => {
    const txt = robotsTxt(seo, site);
    expect(txt).toContain("Allow: /");
    expect(txt).toContain("Disallow: /dashboard");
    expect(txt).toContain("Disallow: /app");
    expect(txt).toContain("Disallow: /register");
    expect(txt).toContain(`Sitemap: ${site}/sitemap.xml`);
    expect(txt).not.toContain("Disallow: /contact");
  });
});

describe("SEO - versao estatica das paginas", () => {
  const data = { siteName: seo.siteName, landing: landingData, hero: heroData, faq: faqData, pricing: pricingData };

  it("landing tem um h1 com o titulo do hero e o FAQ com FAQPage", () => {
    const html = buildSnapshot(landing.path, data, landing.title, landing.description);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).toContain(`<h1>${plain(heroData.title, seo.siteName)}</h1>`);
    if ((landingData.sections.enabled as Record<string, boolean>).faq !== false) {
      expect(html).toContain('"@type":"FAQPage"');
    }
    expect(html).not.toContain("<span");
  });

  it("troca {brandingName} e remove HTML do texto", () => {
    expect(plain('Oi <b>{brandingName}</b>', "Marca")).toBe("Oi Marca");
  });

  it("usa uma rota pública real nas chamadas para cadastro", () => {
    const html = buildSnapshot(landing.path, data, landing.title, landing.description);
    expect(html).toContain('href="/signup"');
    expect(html).not.toContain('href="primaryButtomHeader"');
  });

  it("usa o logo público existente no fallback de carregamento", () => {
    expect(SNAPSHOT_STYLE).toContain('url("/logo.png")');
  });

  it("monta o HTML final: lang, head da pagina no lugar do padrao e conteudo no #root", () => {
    const template = [
      '<html lang="en" class="dark">',
      "<head>",
      "  <title>Padrao</title>",
      '  <meta name="description" content="padrao" data-seo-default />',
      "</head>",
      '<body><div id="root"></div></body></html>',
    ].join("\n");
    const html = renderPageHtml(template, "<title>Pagina</title>", "<p>conteudo</p>", "pt-BR");
    expect(html).toContain('lang="pt-BR"');
    expect(html).not.toContain("Padrao");
    expect(html).not.toContain('content="padrao"');
    expect(html).toContain("<title>Pagina</title>");
    expect(html).toContain('<div id="root"><p>conteudo</p></div>');
    expect(outputFileFor("/landing")).toBe("landing.html");
    expect(outputFileFor("/contact/demo")).toBe("contact/demo.html");
  });
});

describe("SEO - no navegador", () => {
  it("aplica titulo, canonical e JSON-LD na pagina publica e limpa ao sair dela", () => {
    expect(syncSeo(landing.path)).toBe(true);
    expect(document.title).toBe(landing.title);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toContain(landing.path);
    expect(document.head.querySelectorAll("script[data-seo-jsonld]").length).toBe(3);
    // Navegar de novo nao duplica.
    syncSeo(landing.path);
    expect(document.head.querySelectorAll("script[data-seo-jsonld]").length).toBe(3);
    expect(syncSeo("/dashboard")).toBe(false);
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    clearSeo();
  });
});
