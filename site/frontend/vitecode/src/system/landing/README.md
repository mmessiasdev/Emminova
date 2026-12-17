# Landing universal

Módulo de landing page reutilizável entre projetos (React + Vite + Tailwind). **Nenhum nome, texto,
cor, preço, rota ou contato de um produto específico fica no código**: tudo vem de dois lugares
do projeto que usa a landing:

- `src/values/config/branding.ts` — identidade (nome, logo, cores, contatos, lojas de apps, fontes);
- `src/values/data/*.json` — conteúdo e configuração (tema, seções, textos, SEO).

Para usar em outro projeto, copie a pasta `src/system/landing` (e o `seo.plugin.ts`) e forneça os
arquivos de `values` desse projeto.

---

## 1. O que copiar

| Origem (este projeto) | Destino no outro projeto | Observação |
|---|---|---|
| `src/system/landing/` | `src/system/landing/` | o módulo inteiro (temas, seções, SEO, testes) |
| `seo.plugin.ts` | raiz do front (ao lado do `vite.config.ts`) | gera HTML por página, sitemap e robots no build |
| `src/values/data/*.json` | `src/values/data/` | **conteúdo do outro produto** (use estes como modelo) |
| `src/values/config/branding.ts` | `src/values/config/branding.ts` | **identidade do outro produto** |
| `public/og-image.png` | `public/og-image.png` | imagem de compartilhamento do outro produto (1200×630) |

## 2. Configuração do projeto

**Apelidos (Vite + TypeScript)** — o módulo só usa dois:

```ts
// vite.config.ts → resolve.alias
"@landing": path.resolve(__dirname, "./src/system/landing"),
"@values":  path.resolve(__dirname, "./src/values"),
```
```jsonc
// tsconfig → compilerOptions.paths
"@landing/*": ["./src/system/landing/*"],
"@values/*":  ["./src/values/*"]
```

**Plugin de SEO** (opcional, recomendado):

```ts
import { seoPlugin } from "./seo.plugin";
export default defineConfig(({ mode }) => ({
  plugins: [seoPlugin(loadEnv(mode, process.cwd(), "VITE_"))],
  // ...
}));
```
Inclua `seo.plugin.ts` no `tsconfig.node.json`. Na Vercel, use `"cleanUrls": true` no `vercel.json`
para `/landing` servir o `landing.html` gerado.

**Dependências npm**: `react`, `react-dom`, `react-router-dom` (v6), `gsap` (com `ScrollTrigger` e
`SplitText`), `framer-motion`, `lucide-react`, `zod`, `next-themes`, `embla-carousel-react`,
`@studio-freight/lenis`, `clsx`, `tailwind-merge`, `class-variance-authority`,
`@radix-ui/react-toast`, `@radix-ui/react-slot`, `tailwindcss` (tema com as variáveis
`--background`, `--foreground`, `--primary`… no padrão shadcn).

**Rotas (react-router)** — a landing não depende de uma rota fixa:

```tsx
<Route path="/landing" element={<Index />} />          {/* mesmo valor de "path" no landing.json */}
<Route path="/help" element={<PublicHelpCenter />} />
<Route path="/contact" element={<ContactPage />} />
<Route path="/contact/demo" element={<DemoContactPage />} />
```

**SEO na navegação** — no componente que controla o título da página, chame
`syncSeo(pathname)` (aplica o SEO das páginas do `seo.json`) e `clearSeo()` nas rotas que não são
da landing (`@landing/seo/seoRuntime`).

## 3. `branding.ts` — campos usados pela landing

```ts
export const branding = {
  name: "Minha Marca",                     // aparece em títulos, rodapé, {brandingName} nos textos
  logo: "/images/branding/logo.png",       // arquivo em public/ (caminho a partir da raiz, sem import)
  moleculesColor: "#0099ff",               // partículas do theme1
  appStoreUrl: "", playStoreUrl: "",       // seção "download" mostra as lojas quando preenchidos
  colors: {
    light: { background, foreground, primary, secondary, accent, success?, warning?, border?, muted? },
    dark:  { background, foreground, primary, secondary, accent, ... },
    gradients: { primary, glow },
  },
  contact: { email, whatsapp, whatsappLink },
  fonts?: { body?: { family, source? }, display?: { family, source? } },  // opcional
};
```
Cores aceitam `#hex`, `rgb()`, `hsl()` ou canais HSL (`"0 0% 0%"`). O texto sobre a cor primária é
escolhido automaticamente pelo contraste (WCAG).

## 4. `values/data` — arquivos de conteúdo

| Arquivo | Para quê |
|---|---|
| `landing.json` | `theme` (theme1–theme6), `path` (rota da landing), `font-family` (`"system"` ou nome da fonte), `sections.order`/`enabled`, `motion`, `media.resolution`/`fit` |
| `header.json`, `footer.json` | menu (links `#secao` rolam até a seção; `/rota` navega) e rodapé |
| `hero.json` | título (com `<span class="text-primary">` de destaque), `rotating_words`, CTAs, `video_url` (wallpaper: imagem ou vídeo), `wallpaper_overlay_opacity` (força da camada sobre o wallpaper: `0`–`1` ou `"60%"`; padrão `1`; usada nos temas 2 e 4), `side_image` com carrossel (`slides[]`, cada slide com `url`, `alt`, `caption?` e `steps[]`; `slide_duration_ms` em ms, padrão `6000`), `floating_images` (theme4) |
| `products.json`, `showcase.json`, `how-it-works.json`, `tech-features.json`, `benefits.json`, `testimonials.json`, `aboutus.json`, `faq.json`, `cta.json`, `download.json`, `social-proof.json`, `solution-video.json` | uma seção cada |
| `pricing.json` | plano: `name`, `price`, `currency` (ISO, ex. `BRL`), `currency_symbol` (ex. `R$`), `period`, `features`, `cta`/`cta_link` |
| `help.json` | página `/help` |
| `seo.json` | `siteName`, `siteUrl` (ou `VITE_SITE_URL`), `homePath`, `language`/`locale`, `currency`, `software`, `organization`, `pages[]` (título/descrição por rota), `disallow` (robots) |
| `privacy-page.json`, `terms-page.json` | páginas jurídicas (`LegalPage`), com `{brandingName}`, `{branding.contact.email}` e `{contactEmail}` |

Variáveis aceitas nos textos: `{brandingName}`, `{branding.name}`, `{branding.contact.email}`,
`{branding.contact.whatsapp}` e, em algumas seções, `{totalSteps}`.

## 5. Checklist para um projeto novo

1. Copie a pasta e o plugin (item 1) e configure apelidos, rotas e plugin (item 2).
2. Preencha `branding.ts` com a identidade do produto.
3. Reescreva **todos** os JSON de `values/data` com o conteúdo do produto (não reaproveite textos de outro produto).
4. Ajuste `seo.json` (`siteName`, `siteUrl`, `pages`, `organization`) e troque `public/og-image.png`.
5. `npx vitest run src/system/landing` — os testes leem nome/e-mail do `branding.ts` e do `seo.json`, sem valores fixos.
6. `npm run build` e confira `dist/landing.html`, `dist/sitemap.xml` e `dist/robots.txt`.

Detalhes do SEO: `IMPROVEMENT_INDEX_SEARCH.md` (raiz do repositório Emmiplace).
