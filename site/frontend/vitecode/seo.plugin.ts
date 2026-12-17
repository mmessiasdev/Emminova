import type { Plugin } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { headHtml, jsonLd, resolveSiteUrl, robotsTxt, sitemapXml, type SeoConfig } from './src/system/landing/seo/seoCore.ts';
import { buildSnapshot, SNAPSHOT_STYLE, type SnapshotData } from './src/system/landing/seo/seoSnapshot.ts';
import { siteLinks, siteSnapshot, siteStructuredData, type SiteContent } from './src/seo/siteSeo.ts';

/** Arquivo gerado para a rota ("/produtos/emmiplay" -> "produtos/emmiplay.html"). */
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
      const json = async (name: string) =>
        JSON.parse(await readFile(resolve(root, 'src/values/data', `${name}.json`), 'utf8'));
      const seo = await json('seo') as SeoConfig;
      const products = await json('products');
      const content: SiteContent = {
        products: products.items,
        productsTitle: products.title,
        productsDescription: products.description,
        onDemand: await json('on-demand'),
      };
      const snapshot: SnapshotData = {
        siteName: seo.siteName,
        products,
        landing: await json('landing'),
        header: await json('header'),
        hero: await json('hero'),
        solutionVideo: await json('solution-video'),
        socialProof: await json('social-proof'),
        showcase: await json('showcase'),
        howItWorks: await json('how-it-works'),
        techFeatures: await json('tech-features'),
        download: await json('download'),
        benefits: await json('benefits'),
        testimonials: await json('testimonials'),
        pricing: await json('pricing'),
        aboutus: await json('aboutus'),
        faq: await json('faq'),
        cta: await json('cta'),
        help: await json('help'),
      };
      const template = await readFile(resolve(outputDirectory, 'index.html'), 'utf8');
      const siteUrl = resolveSiteUrl(seo);

      for (const page of seo.pages) {
        const extraData = siteStructuredData(page.path, seo, siteUrl, content)
          .map((item) => `<script type="application/ld+json" data-seo-jsonld>${jsonLd(item)}</script>`);
        const head = [SNAPSHOT_STYLE, headHtml(seo, page, siteUrl), ...extraData].join('\n    ');

        let body = buildSnapshot(page.path, snapshot, page.title, page.description)
          .replace('<footer>', () => `<footer>${siteLinks(content)}`)
          .replace('{totalSteps}', String(snapshot.howItWorks?.items?.length ?? ''))
          // Fora da home, "#secao" só existe na página inicial.
          .replace(/href="#/g, page.path === '/' ? 'href="#' : 'href="/#');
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
