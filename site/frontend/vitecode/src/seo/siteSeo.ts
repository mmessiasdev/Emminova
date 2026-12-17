import { escapeHtml, findSeoPage, type SeoConfig } from '../system/landing/seo/seoCore.ts';

/**
 * SEO das páginas próprias do site (produtos e software sob demanda), que ficam fora da landing.
 * Funções puras, sem DOM e sem aliases: usadas no navegador (SiteSeo.tsx) e no build (seo.plugin.ts).
 */

type Entry = { title: string; description: string };

export interface Product {
  slug: string;
  name: string;
  description: string;
  image: string;
  logo: string;
  link: string;
  documentationUrl?: string;
  page: { category: string; headline: string; intro: string; features: Entry[]; audience: string[] };
}

export interface SiteContent {
  products: Product[];
  productsTitle: string;
  productsDescription: string;
  onDemand: {
    title: string;
    description: string;
    servicesTitle: string;
    services: Entry[];
    startTitle: string;
    startDescription: string;
    ctaTitle: string;
    ctaDescription: string;
  };
}

export const PRODUCTS_PATH = '/produtos';
export const ON_DEMAND_PATH = '/software-sob-demanda';
export const productPath = (slug: string) => `${PRODUCTS_PATH}/${slug}`;

const normalize = (path: string) => path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
const productOf = (path: string, content: SiteContent) =>
  content.products.find((product) => productPath(product.slug) === normalize(path));

/** Schema.org que o núcleo da landing não gera: produtos, serviço sob demanda e trilha de navegação. */
export function siteStructuredData(path: string, config: SeoConfig, siteUrl: string, content: SiteContent): object[] {
  const route = normalize(path);
  const url = (to: string) => `${siteUrl}${to}`;
  const organization = { '@id': `${siteUrl}/#organization` };
  const context = { '@context': 'https://schema.org' };

  const breadcrumb = (...trail: [string, string][]) => ({
    ...context,
    '@type': 'BreadcrumbList',
    itemListElement: [['Início', '/'], ...trail].map(([name, to], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: url(to),
    })),
  });
  const service = {
    ...context,
    '@type': 'Service',
    '@id': `${siteUrl}${ON_DEMAND_PATH}#service`,
    name: content.onDemand.title,
    serviceType: 'Desenvolvimento de software sob demanda',
    description: content.onDemand.description,
    url: url(ON_DEMAND_PATH),
    areaServed: 'BR',
    provider: organization,
  };
  const productList = {
    ...context,
    '@type': 'ItemList',
    name: `Produtos da ${config.siteName}`,
    itemListElement: content.products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: product.name,
      url: url(productPath(product.slug)),
    })),
  };

  if (route === '/') {
    return [
      {
        ...context,
        ...organization,
        '@type': 'Organization',
        description: findSeoPage(config, '/')?.description,
        knowsAbout: ['Software house', 'Software sob demanda', ...content.products.map((product) => product.page.category)],
      },
      productList,
      service,
    ];
  }
  if (route === PRODUCTS_PATH) return [productList, breadcrumb(['Produtos', PRODUCTS_PATH])];
  if (route === ON_DEMAND_PATH) return [service, breadcrumb(['Software sob demanda', ON_DEMAND_PATH])];

  const product = productOf(route, content);
  if (!product) return [];
  return [
    {
      ...context,
      '@type': 'SoftwareApplication',
      name: product.name,
      description: product.page.intro,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: product.page.category,
      operatingSystem: 'Web',
      url: url(productPath(product.slug)),
      sameAs: product.link,
      image: url(product.image),
      featureList: product.page.features.map((feature) => feature.title),
      publisher: organization,
    },
    breadcrumb(['Produtos', PRODUCTS_PATH], [product.name, productPath(product.slug)]),
  ];
}

const tag = (name: string, text: string) => `<${name}>${escapeHtml(text)}</${name}>`;
const anchor = (href: string, text: string) => `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`;
const entries = (items: Entry[]) =>
  `<ul>${items.map((item) => `<li>${tag('h3', item.title)}${tag('p', item.description)}</li>`).join('')}</ul>`;

/** Conteúdo estático das páginas próprias, com o mesmo texto que o React mostra. `null`: página da landing. */
export function siteSnapshot(path: string, content: SiteContent): string | null {
  const route = normalize(path);
  if (route === PRODUCTS_PATH) {
    return `${tag('h1', content.productsTitle)}${tag('p', content.productsDescription)}<ul>${content.products
      .map((product) => `<li><h2>${anchor(productPath(product.slug), product.name)}</h2>${tag('p', product.description)}</li>`)
      .join('')}</ul>`;
  }
  if (route === ON_DEMAND_PATH) {
    const page = content.onDemand;
    return [
      tag('h1', page.title), tag('p', page.description),
      tag('h2', page.servicesTitle), entries(page.services),
      tag('h2', page.startTitle), tag('p', page.startDescription),
      tag('h2', page.ctaTitle), tag('p', page.ctaDescription), `<p>${anchor('/contact', 'Pedir proposta')}</p>`,
    ].join('');
  }
  const product = productOf(route, content);
  if (!product) return null;
  return [
    `<p>${anchor('/', 'Início')} / ${anchor(PRODUCTS_PATH, 'Produtos')}</p>`,
    tag('h1', `${product.name}: ${product.page.headline}`), tag('p', product.page.intro),
    `<p>${anchor(product.link, `Acessar o ${product.name}`)}</p>`,
    tag('h2', `O que o ${product.name} faz`), entries(product.page.features),
    tag('h2', 'Para quem é'), `<ul>${product.page.audience.map((item) => tag('li', item)).join('')}</ul>`,
  ].join('');
}

/** Links internos no fim de toda página estática, como no rodapé do site. */
export const siteLinks = (content: SiteContent) =>
  `<nav aria-label="Produtos e serviços">${[
    anchor(PRODUCTS_PATH, 'Produtos'),
    ...content.products.map((product) => anchor(productPath(product.slug), product.name)),
    anchor(ON_DEMAND_PATH, 'Software sob demanda'),
    anchor('/contact', 'Contato'),
    anchor('/help', 'Central de Ajuda'),
    anchor('/privacy', 'Política de Privacidade'),
    anchor('/terms', 'Termos de Uso'),
  ].join(' ')}</nav>`;
