export interface BrandFontDefinition {
  family: string;
  source?: string;
}

/**
 * Fontes do branding.ts. Tudo opcional: sem `fonts` (ou sem `body`/`display`), a variavel
 * correspondente nao e alterada e vale a fonte padrao do index.css / Tailwind.
 */
export interface BrandFonts {
  body?: BrandFontDefinition;
  display?: BrandFontDefinition;
}

interface FontLinkReference {
  count: number;
  link: HTMLLinkElement;
}

interface DocumentFontState {
  installs: number;
  previousBody: string;
  previousDisplay: string;
  sources: Map<string, FontLinkReference>;
}

const documentStates = new WeakMap<Document, DocumentFontState>();

export function fontStack(definition: BrandFontDefinition): string {
  const family = (definition.family ?? "").trim().replace(/["']/g, "");
  return family ? `"${family}", system-ui, sans-serif` : "system-ui, sans-serif";
}

const hasFamily = (definition?: BrandFontDefinition): definition is BrandFontDefinition =>
  typeof definition?.family === "string" && Boolean(definition.family.trim());

export function installBrandFonts(fonts: BrandFonts | undefined, targetDocument: Document): () => void {
  const body = hasFamily(fonts?.body) ? fonts!.body : undefined;
  const display = hasFamily(fonts?.display) ? fonts!.display : undefined;
  // Nada configurado: nao mexe nas fontes da pagina.
  if (!body && !display) return () => undefined;
  const root = targetDocument.documentElement;
  let state = documentStates.get(targetDocument);
  if (!state) {
    state = {
      installs: 0,
      previousBody: root.style.getPropertyValue("--font-body"),
      previousDisplay: root.style.getPropertyValue("--font-display"),
      sources: new Map(),
    };
    documentStates.set(targetDocument, state);
  }
  state.installs += 1;
  if (body) root.style.setProperty("--font-body", fontStack(body));
  if (display) root.style.setProperty("--font-display", fontStack(display));

  const sources = new Set([body?.source?.trim(), display?.source?.trim()].filter(Boolean) as string[]);
  for (const source of sources) {
    const existing = state.sources.get(source);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const link = targetDocument.createElement("link");
    link.rel = "stylesheet";
    link.href = source;
    link.dataset.landingFont = "true";
    targetDocument.head.appendChild(link);
    state.sources.set(source, { count: 1, link });
  }

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    for (const source of sources) {
      const reference = state?.sources.get(source);
      if (!reference) continue;
      reference.count -= 1;
      if (reference.count === 0) {
        reference.link.remove();
        state?.sources.delete(source);
      }
    }
    if (!state) return;
    state.installs -= 1;
    if (state.installs === 0) {
      if (state.previousBody) root.style.setProperty("--font-body", state.previousBody);
      else root.style.removeProperty("--font-body");
      if (state.previousDisplay) root.style.setProperty("--font-display", state.previousDisplay);
      else root.style.removeProperty("--font-display");
      documentStates.delete(targetDocument);
    }
  };
}
