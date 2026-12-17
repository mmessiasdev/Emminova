import { escapeHtml, jsonLd } from "./seoCore.ts";

/**
 * Versao estatica (HTML puro) do conteudo das paginas publicas, gerada no build a partir dos
 * mesmos JSON de values/data. Vai dentro do <div id="root"> do HTML de cada pagina: buscadores
 * e previas de redes sociais leem o texto real sem executar JavaScript; no navegador o React
 * substitui esse conteudo pela pagina completa assim que carrega.
 *
 * Funcoes puras (sem DOM e sem aliases) para rodar no Node durante o build.
 */

type Json = Record<string, any>;

export interface SnapshotData {
  siteName: string;
  landing: Json;
  header?: Json;
  hero?: Json;
  solutionVideo?: Json;
  socialProof?: Json;
  products?: Json;
  showcase?: Json;
  howItWorks?: Json;
  techFeatures?: Json;
  download?: Json;
  benefits?: Json;
  testimonials?: Json;
  pricing?: Json;
  aboutus?: Json;
  faq?: Json;
  cta?: Json;
  help?: Json;
}

/** Texto limpo: troca as variaveis de marca e remove HTML (ex.: <span> do titulo do hero). */
export function plain(value: unknown, siteName: string): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\{\s*branding(?:Name|\.name)\s*\}/g, siteName)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Rota da landing (landing.json `path`, padrao "/landing"). */
const landingPathOf = (data: SnapshotData): string =>
  (typeof data.landing?.path === "string" && data.landing.path.trim().startsWith("/") ? data.landing.path.trim() : "/landing");

const list = (value: unknown): Json[] => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);

function link(href: unknown, label: unknown, siteName: string) {
  const text = plain(label, siteName);
  if (typeof href !== "string" || !href.trim() || !text) return "";
  return `<a href="${escapeHtml(href.trim())}">${escapeHtml(text)}</a>`;
}

function section(id: string, title: string, body: string[], description?: string) {
  const parts = [
    title ? `<h2>${escapeHtml(title)}</h2>` : "",
    description ? `<p>${escapeHtml(description)}</p>` : "",
    ...body,
  ].filter(Boolean);
  return parts.length ? `<section id="${id}">${parts.join("")}</section>` : "";
}

function items(entries: Json[], siteName: string, titleKey = "title", descriptionKey = "description") {
  const rows = entries
    .map((entry) => {
      const title = plain(entry[titleKey] ?? entry.name, siteName);
      const description = plain(entry[descriptionKey], siteName);
      if (!title && !description) return "";
      return `<li>${title ? `<h3>${escapeHtml(title)}</h3>` : ""}${description ? `<p>${escapeHtml(description)}</p>` : ""}</li>`;
    })
    .filter(Boolean);
  return rows.length ? `<ul>${rows.join("")}</ul>` : "";
}

/** Secoes visiveis na ordem do landing.json (mesma regra do app: habilitada e com conteudo). */
function landingSections(data: SnapshotData): string[] {
  const s = data.siteName;
  const order: string[] = Array.isArray(data.landing?.sections?.order) ? data.landing.sections.order : [];
  const enabled: Json = data.landing?.sections?.enabled ?? {};
  const isOn = (id: string) => enabled[id] !== false;
  const out: string[] = [];

  for (const id of order) {
    if (id === "hero" || !isOn(id)) continue;
    switch (id) {
      case "solutionVideo": {
        const d = data.solutionVideo;
        if (d && d.enabled !== false && d.videoUrl) out.push(section(id, plain(d.title, s), [], plain(d.description, s)));
        break;
      }
      case "socialProof": {
        const names = list(data.socialProof?.companies).map((c) => plain(c.name, s)).filter(Boolean);
        if (names.length) out.push(section(id, plain(data.socialProof?.title, s), [`<p>${escapeHtml(names.join(" · "))}</p>`]));
        break;
      }
      case "products":
        out.push(section(id, plain(data.products?.title, s), [items(list(data.products?.items), s, "name")], plain(data.products?.description, s)));
        break;
      case "showcase":
        out.push(section(id, plain(data.showcase?.title, s), [items(list(data.showcase?.items), s)], plain(data.showcase?.description, s)));
        break;
      case "howItWorks":
        out.push(section(id, plain(data.howItWorks?.title, s), [items(list(data.howItWorks?.items ?? data.howItWorks?.steps), s)], plain(data.howItWorks?.description, s)));
        break;
      case "techFeatures":
        out.push(section(id, plain(data.techFeatures?.title, s), [items(list(data.techFeatures?.items), s)], plain(data.techFeatures?.description, s)));
        break;
      case "download": {
        const d = data.download;
        const links = [link(d?.cta_primary?.link, d?.cta_primary?.text, s), link(d?.cta_secondary?.link, d?.cta_secondary?.text, s)].filter(Boolean);
        if (links.length) out.push(section(id, plain(d?.title, s), [`<p>${links.join(" ")}</p>`], plain(d?.description, s)));
        break;
      }
      case "benefits":
        out.push(section(id, plain(data.benefits?.title, s), [items(list(data.benefits?.items), s)], plain(data.benefits?.description, s)));
        break;
      case "testimonials": {
        const quotes = [...list(data.testimonials?.items), ...(data.testimonials?.highlight ? [data.testimonials.highlight] : [])]
          .map((t) => {
            const quote = plain(t.quote, s);
            if (!quote) return "";
            const who = [plain(t.name, s), [plain(t.role, s), plain(t.company, s)].filter(Boolean).join(", ")].filter(Boolean).join(" — ");
            return `<figure><blockquote>${escapeHtml(quote)}</blockquote>${who ? `<figcaption>${escapeHtml(who)}</figcaption>` : ""}</figure>`;
          })
          .filter(Boolean);
        if (quotes.length) out.push(section(id, plain(data.testimonials?.title, s), quotes));
        break;
      }
      case "pricing": {
        const plan = data.pricing?.plan;
        if (!plan?.name || !plan?.price) break;
        const features = list((plan.features ?? []).map((f: unknown) => ({ title: f })));
        out.push(section(id, plain(data.pricing?.title, s), [
          `<h3>${escapeHtml(plain(plan.name, s))}</h3>`,
          `<p>${escapeHtml(String(plan.currency_symbol || "R$"))} ${escapeHtml(String(plan.price))}${plan.period ? escapeHtml(String(plan.period)) : ""}</p>`,
          plan.description ? `<p>${escapeHtml(plain(plan.description, s))}</p>` : "",
          items(features, s),
          link(plan.cta_link ?? data.header?.ctaButtons?.primary?.path, plan.cta, s),
        ], plain(data.pricing?.description, s)));
        break;
      }
      case "aboutUs":
        out.push(section(id, plain(data.aboutus?.title, s), [], plain(data.aboutus?.description, s)));
        break;
      case "faq": {
        const qa = list(data.faq?.items)
          .map((q) => ({ question: plain(q.question, s), answer: plain(q.answer, s) }))
          .filter((q) => q.question && q.answer);
        if (!qa.length) break;
        const body = qa.map((q) => `<h3>${escapeHtml(q.question)}</h3><p>${escapeHtml(q.answer)}</p>`);
        // FAQPage aqui (e nao no <head>): o React troca este conteudo e o LandingFaq gera o seu.
        body.push(`<script type="application/ld+json">${jsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: qa.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
        })}</script>`);
        out.push(section(id, plain(data.faq?.title, s), body, plain(data.faq?.description, s)));
        break;
      }
      case "cta": {
        const d = data.cta;
        const links = [link(d?.cta_primary?.link, d?.cta_primary?.text, s), link(d?.cta_secondary?.link, d?.cta_secondary?.text, s)].filter(Boolean);
        out.push(section(id, plain(d?.title, s), links.length ? [`<p>${links.join(" ")}</p>`] : [], plain(d?.description, s)));
        break;
      }
      default:
        break;
    }
  }
  return out.filter(Boolean);
}

function nav(data: SnapshotData) {
  const s = data.siteName;
  const links = list(data.header?.navLinks).map((l) => link(l.href, l.label, s)).filter(Boolean);
  const primary = data.header?.ctaButtons?.primary;
  if (primary) links.push(link(primary.path, primary.label, s));
  return `<header><a href="${escapeHtml(landingPathOf(data))}"><strong>${escapeHtml(s)}</strong></a>${links.length ? `<nav aria-label="Principal">${links.join(" ")}</nav>` : ""}</header>`;
}

function landingPage(data: SnapshotData) {
  const s = data.siteName;
  const hero = data.hero ?? {};
  const actions = [link(hero.cta_primary?.link, hero.cta_primary?.text, s), link(hero.cta_secondary?.link, hero.cta_secondary?.text, s)].filter(Boolean);
  return [
    `<section id="hero"><h1>${escapeHtml(plain(hero.title, s))}</h1>`,
    hero.description ? `<p>${escapeHtml(plain(hero.description, s))}</p>` : "",
    actions.length ? `<p>${actions.join(" ")}</p>` : "",
    "</section>",
    ...landingSections(data),
  ].join("");
}

function helpPage(data: SnapshotData) {
  const s = data.siteName;
  const help = data.help ?? {};
  const guides = list(help.guides).map((g) => {
    const steps = (Array.isArray(g.steps) ? g.steps : []).map((step: unknown) => `<li>${escapeHtml(plain(step, s))}</li>`).join("");
    return `<section><h2>${escapeHtml(plain(g.title, s))}</h2><p>${escapeHtml(plain(g.description, s))}</p>${steps ? `<ol>${steps}</ol>` : ""}</section>`;
  });
  const faq = list(help.faq?.items).map((f) => `<h3>${escapeHtml(plain(f.title, s))}</h3><p>${escapeHtml(plain(f.solution, s))}</p>`);
  return [
    `<h1>${escapeHtml(plain(help.header?.title, s) || "Central de Ajuda")}</h1>`,
    help.header?.description ? `<p>${escapeHtml(plain(help.header.description, s))}</p>` : "",
    ...guides,
    faq.length ? `<section><h2>${escapeHtml(plain(help.faq?.title, s))}</h2>${faq.join("")}</section>` : "",
    help.support?.title
      ? `<section><h2>${escapeHtml(plain(help.support.title, s))}</h2><p>${escapeHtml(plain(help.support.description, s))}</p>${
        list(help.support.buttons).filter((b) => b.type === "navigate").map((b) => `<p>${link(b.path, b.label, s)}</p>`).join("")
      }</section>`
      : "",
  ].join("");
}

function simplePage(data: SnapshotData, title: string, description: string) {
  const primary = data.header?.ctaButtons?.primary;
  const links = [
    link(landingPathOf(data), data.siteName, data.siteName),
    primary ? link(primary.path, primary.label, data.siteName) : "",
  ].filter(Boolean);
  return `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${links.length ? `<p>${links.join(" ")}</p>` : ""}`;
}

/** HTML estatico da pagina (dentro do #root). `title`/`description` vem do seo.json. */
export function buildSnapshot(path: string, data: SnapshotData, title: string, description: string): string {
  let main: string;
  if (path === landingPathOf(data)) main = landingPage(data);
  else if (path === "/help" && data.help) main = helpPage(data);
  else main = simplePage(data, title.split("|")[0].trim(), description);
  return `<div class="seo-snapshot" data-seo-snapshot>${nav(data)}<main>${main}</main><footer><p>${escapeHtml(data.siteName)}</p></footer></div>`;
}

/**
 * Estilo da versao estatica.
 * - Sem JavaScript (buscadores simples, JS desligado): o texto aparece, minimo e legivel.
 * - Com JavaScript: a versao estatica fica invisivel (continua no HTML para os buscadores) e,
 *   ate o React trocar o conteudo do #root, aparece so o fundo do tema com o logo pulsando.
 *   Sem isso o visitante via ~meio segundo de texto sem estilo antes do site real.
 * O script marca `html.js` antes do primeiro desenho da pagina.
 *
 * Nunca fica preso no carregamento: se algum script falhar antes de o app montar, ou se ele
 * nao montar em 6 s, a classe sai e o conteudo estatico (com links de login/cadastro) volta.
 */
export const SNAPSHOT_STYLE = `<script>(function(){var d=document.documentElement;d.classList.add('js');
function stuck(){var r=document.getElementById('root');return !r||!!(r.firstElementChild&&r.firstElementChild.hasAttribute('data-seo-snapshot'));}
function reveal(why){if(d.classList.contains('js')&&stuck()){d.classList.remove('js');d.setAttribute('data-boot-error',why);if(window.console)console.warn('[EmmiMap] app nao carregou ('+why+'); exibindo conteudo estatico.');var b=document.createElement('div');b.className='seo-boot-error';b.textContent='Não foi possível carregar o app ('+why+'). ';var a=document.createElement('a');a.href='';a.textContent='Recarregar';b.appendChild(a);(document.body||d).appendChild(b);var r=document.getElementById('root');if(r&&window.MutationObserver){var o=new MutationObserver(function(){if(!stuck()){b.remove();d.removeAttribute('data-boot-error');o.disconnect();}});o.observe(r,{childList:true});}}}
window.addEventListener('error',function(e){var t=e&&e.target;if(t&&t!==window&&t.tagName!=='SCRIPT')return;reveal(e&&e.message?e.message:'erro ao carregar script');},true);
window.addEventListener('unhandledrejection',function(){reveal('promessa rejeitada');});
setTimeout(function(){reveal('tempo esgotado');},20000);})()</script>
<style data-seo-snapshot-style>
html.js .seo-snapshot{visibility:hidden}
html.js body{background:#fff}
html.js.dark body{background:#000}
.seo-boot-error{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;max-width:calc(100% - 32px);padding:10px 14px;border-radius:10px;background:#1b1b1b;color:#fff;font:13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)}
.seo-boot-error a{color:#7cc4ff;font-weight:600}
html.js #root:has(>.seo-snapshot)::after{content:"";position:fixed;inset:0;margin:auto;width:56px;height:56px;background:url("/logo.png") center/contain no-repeat;animation:seo-boot 1.2s ease-in-out infinite}
@keyframes seo-boot{0%,100%{opacity:.35;transform:scale(.94)}50%{opacity:1;transform:scale(1)}}
@media (prefers-reduced-motion:reduce){html.js #root:has(>.seo-snapshot)::after{animation:none;opacity:.8}}
.seo-snapshot{font-family:Inter,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:24px 20px 64px;line-height:1.6;color:#1b1b1b}
html.dark .seo-snapshot{color:#f5f5f5}
.seo-snapshot header{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;margin-bottom:48px}
.seo-snapshot nav{display:flex;flex-wrap:wrap;gap:16px}
.seo-snapshot a{color:inherit}
.seo-snapshot h1{font-size:clamp(2rem,5vw,3.2rem);line-height:1.1;margin:0 0 16px}
.seo-snapshot h2{font-size:1.6rem;margin:56px 0 12px}
.seo-snapshot h3{font-size:1.1rem;margin:20px 0 4px}
.seo-snapshot ul{padding-left:20px}
.seo-snapshot blockquote{margin:16px 0 4px;font-style:italic}
</style>`;
