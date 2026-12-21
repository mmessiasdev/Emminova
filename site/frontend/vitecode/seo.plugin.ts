import type { Plugin } from 'vite';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { headHtml, jsonLd, resolveSiteUrl, robotsTxt, sitemapXml, type SeoConfig } from './src/system/landing/seo/seoCore.ts';
import { buildSnapshot, SNAPSHOT_STYLE, type SnapshotData } from './src/system/landing/seo/seoSnapshot.ts';
import { siteLinks, siteSnapshot, siteStructuredData, type SiteContent } from './src/seo/siteSeo.ts';
import { branding } from './src/values/config/branding.ts';

/** Arquivo gerado para a rota ("/products/emmiplay" -> "products/emmiplay.html"). */
export function outputFileFor(pathname: string): string {
  const path = pathname.split('?')[0].replace(/^\/+|\/+$/g, '');
  return path ? `${path}.html` : 'index.html';
}

/** Injeta no template do Vite o <head> da página e o conteúdo estático. */
export function renderPageHtml(template: string, head: string, content: string, language: string): string {
  // Substituições por função: o conteúdo pode ter "$", que o replace interpretaria.
  return template
    .replace(/(<html\b[^>]*\blang=["'])[^"']*(["'])/i, (_, before, after) => `${before}${language}${after}`)
    .replace(/\s*<title\b[^>]*>[\s\S]*?<\/title>/i, '')
    .replace(/\s*<meta\b[^>]*\bdata-seo-default\b[^>]*>/gi, '')
    .replace('</head>', () => `${head}\n</head>`)
    .replace(/<div\s+id=["']root["']\s*><\/div>/i, () => `<div id="root">${content}</div>`);
}

/**
 * Gera no build um HTML completo para cada página do seo.json, além de sitemap.xml e robots.txt.
 * Os buscadores recebem título, descrição, dados estruturados e texto sem executar JavaScript.
 */
export function seoPlugin(): Plugin {
  let root = process.cwd();
  let outputDirectory = '';

  return {
    name: 'emminova-seo-static-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outputDirectory = resolve(config.root, config.build.outDir);
    },
    async writeBundle() {
      // Nas landings de serviço, o arquivo da pasta do segmento tem prioridade (como no getLandingData).
      const json = async (name: string, segmentPath = 'data') => {
        const file = resolve(root, 'src/values', segmentPath, `${name}.json`);
        return JSON.parse(await readFile(existsSync(file) ? file : resolve(root, 'src/values/data', `${name}.json`), 'utf8'));
      };
      const seo = await json('seo') as SeoConfig;
      const products = await json('products');
      const content: SiteContent = {
        products: products.items,
        productsTitle: products.title,
        productsDescription: products.description,
        onDemand: await json('on-demand'),
        services: await json('services'),
      };
      const snapshotData = async (segmentPath?: string): Promise<SnapshotData> => ({
        siteName: seo.siteName,
        products: await json('products', segmentPath),
        landing: await json('landing', segmentPath),
        header: await json('header', segmentPath),
        hero: await json('hero', segmentPath),
        solutionVideo: await json('solution-video', segmentPath),
        socialProof: await json('social-proof', segmentPath),
        showcase: await json('showcase', segmentPath),
        howItWorks: await json('how-it-works', segmentPath),
        techFeatures: await json('tech-features', segmentPath),
        download: await json('download', segmentPath),
        benefits: await json('benefits', segmentPath),
        testimonials: await json('testimonials', segmentPath),
        pricing: await json('pricing', segmentPath),
        aboutus: await json('aboutus', segmentPath),
        faq: await json('faq', segmentPath),
        cta: await json('cta', segmentPath),
        help: await json('help'),
      });
      const mainSnapshot = await snapshotData();
      const segments = Object.values(branding.url_landing_types);
      const template = await readFile(resolve(outputDirectory, 'index.html'), 'utf8');
      const siteUrl = resolveSiteUrl(seo);

      for (const page of seo.pages) {
        const extraData = siteStructuredData(page.path, seo, siteUrl, content)
          .map((item) => `<script type="application/ld+json" data-seo-jsonld>${jsonLd(item)}</script>`);
        const head = [SNAPSHOT_STYLE, headHtml(seo, page, siteUrl), ...extraData].join('\n    ');

        const segment = segments.find(({ route }) => route === page.path);
        const snapshot = segment ? await snapshotData(segment.path) : mainSnapshot;
        // O landing.json descreve toda landing como "/".
        const isLanding = Boolean(segment) || page.path === '/';

        let body = buildSnapshot(isLanding ? '/' : page.path, snapshot, page.title, page.description)
          .replace('<footer>', () => `<footer>${siteLinks(content)}`)
          .replace('{totalSteps}', String(snapshot.howItWorks?.items?.length ?? ''))
          // Fora das landings, "#secao" só existe na página inicial.
          .replace(/href="#/g, isLanding ? 'href="#' : 'href="/#');
        const ownContent = siteSnapshot(page.path, content);
        if (ownContent) body = body.replace(/<main>[\s\S]*<\/main>/, () => `<main>${ownContent}</main>`);

        const file = resolve(outputDirectory, outputFileFor(page.path));
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, renderPageHtml(template, head, body, seo.language));
      }

      const lastmod = new Date().toISOString().slice(0, 10);
      await writeFile(resolve(outputDirectory, 'robots.txt'), robotsTxt(seo, siteUrl));
      await writeFile(resolve(outputDirectory, 'sitemap.xml'), sitemapXml(seo, siteUrl, lastmod));
    },
  };
}
