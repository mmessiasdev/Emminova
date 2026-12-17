import { landingConfiguration } from "../../model/landingContent";

/**
 * Rota da landing (`path` no landing.json, padrao "/landing"). Links "#secao" clicados numa
 * pagina que nao tem a secao levam para ca e rolam ate ela. Precisa bater com a rota do App.
 */
export const LANDING_PATH = landingConfiguration.path;

/**
 * Apelidos de ancora: os componentes do theme1 usam ids em portugues ("como-funciona",
 * "produto"...) e os temas 2-6 usam o id da secao ("howItWorks", "benefits"...). Um link com
 * qualquer um dos nomes do grupo encontra a secao em qualquer tema.
 */
const ANCHOR_GROUPS: string[][] = [
  ["hero", "inicio", "topo"],
  ["solutionVideo", "video-solucao", "video"],
  ["socialProof", "clientes", "empresas"],
  ["products", "produtos", "recursos"],
  ["showcase", "plataforma"],
  ["howItWorks", "como-funciona", "comofunciona", "passos"],
  ["techFeatures", "funcionalidades"],
  ["download", "app", "aplicativo"],
  ["benefits", "produto", "beneficios"],
  ["testimonials", "depoimentos"],
  ["pricing", "precos", "planos"],
  ["aboutUs", "aboutus", "sobre", "sobre-nos"],
  ["faq", "perguntas", "duvidas"],
  ["cta", "comecar"],
];

const normalize = (value: string) => value.trim().replace(/^.*#/, "").toLowerCase();

/** URL absoluta para outro dominio (ex.: cadastro central a partir de um dominio de segmento). */
export function isExternalLandingHref(href: string): boolean {
  if (!/^https?:\/\//i.test(href.trim())) return false;
  if (typeof window === "undefined") return true;
  try {
    return new URL(href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

/** Ids a tentar para uma ancora: ela mesma e os apelidos do grupo dela. */
export function anchorCandidates(anchor: string): string[] {
  const raw = anchor.trim().replace(/^.*#/, "");
  const group = ANCHOR_GROUPS.find((names) => names.some((name) => name.toLowerCase() === normalize(anchor)));
  return [raw, ...(group ?? []).filter((name) => name !== raw)];
}

/** Elemento da secao na pagina atual (pelo id exato ou por um apelido). */
export function findSection(anchor: string): HTMLElement | null {
  for (const id of anchorCandidates(anchor)) {
    const element = id ? document.getElementById(id) : null;
    if (element) return element;
  }
  return null;
}

/**
 * Leva ate a secao: rola se ela existe nesta pagina; senao abre a landing, que rola ate ela
 * ao carregar (estado `scrollTo`). Retorna true se rolou aqui mesmo.
 */
export function goToSection(
  anchor: string,
  navigate: (to: string, options?: { state?: unknown }) => void,
  behavior: ScrollBehavior,
): boolean {
  const element = findSection(anchor);
  if (element) {
    element.scrollIntoView({ behavior });
    return true;
  }
  navigate(LANDING_PATH, { state: { scrollTo: anchor.replace(/^.*#/, "") } });
  return false;
}
