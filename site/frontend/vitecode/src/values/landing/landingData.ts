import { branding } from '../config/branding';
import { parseLandingAddress } from '../landing/landingAddress';
import { rewriteLandingAuthLinks } from './registrationRouting';

type LandingSegment = { url: string; path: string; route?: string };
type LandingFiles = Record<string, unknown>;

// Eager imports keep the selection synchronous for the existing landing modules.
const landingFiles = import.meta.glob('/src/values/data/**/*.json', {
  eager: true,
  import: 'default',
}) as LandingFiles;

const normalizeRoute = (route: string) => route.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

/**
 * Segmento da landing: pelo domínio (raiz do host do segmento) ou, no domínio principal,
 * pela rota do segmento (ex.: `/corporate-tv`).
 */
export function resolveLandingSegment(
  hostname: string,
  pathname: string,
  segments: Record<string, LandingSegment>,
): [string, LandingSegment] | undefined {
  const entries = Object.entries(segments);
  const byHost = entries.find(([, { url }]) => parseLandingAddress(url)?.host.toLowerCase() === hostname.toLowerCase());
  if (byHost) return byHost;
  const route = normalizeRoute(pathname);
  return route === '/' ? undefined : entries.find(([, { route: segmentRoute }]) => segmentRoute && normalizeRoute(segmentRoute) === route);
}

export function selectLandingData(
  fileName: string,
  hostname: string,
  segments: Record<string, LandingSegment>,
  files: LandingFiles,
  pathname = '/',
): unknown {
  const segment = resolveLandingSegment(hostname, pathname, segments)?.[1];
  const segmentPath = segment?.path.replace(/^\/+|\/+$/g, '');
  if (segmentPath && /^data\/(?:[\w-]+\/)*[\w-]+$/.test(segmentPath)) {
    const key = `/src/values/${segmentPath}/${fileName}`;
    if (Object.prototype.hasOwnProperty.call(files, key)) return files[key];
  }
  return files[`/src/values/data/${fileName}`];
}

const currentHost = () => (typeof window === 'undefined' ? '' : (window.location.host || window.location.hostname));
const currentPathname = () => (typeof window === 'undefined' ? '/' : window.location.pathname);

/** Segmento da página atual (domínio ou rota). */
export const currentLandingSegment = () =>
  resolveLandingSegment(currentHost(), currentPathname(), branding.url_landing_types)?.[0];

/** Segmento dos dados carregados: os JSON são escolhidos uma vez, quando a página abre. */
export const loadedLandingSegment = currentLandingSegment();

export function getLandingData(fileName: string): unknown {
  const data = selectLandingData(fileName, currentHost(), branding.url_landing_types, landingFiles, currentPathname());
  const segment = loadedLandingSegment;
  // Fora dos domínios de segmento só as referências viram as rotas padrão do branding;
  // os demais links ficam como estão (sem trocar por endereço absoluto de produção).
  return rewriteLandingAuthLinks(data, segment, fileName === 'header.json', branding.url_landing_types, Boolean(segment));
}

export function segmentSiteUrl(hostname: string, fallback?: string): string | undefined {
  const segment = Object.values(branding.url_landing_types).find(
    ({ url }) => parseLandingAddress(url)?.host.toLowerCase() === hostname.toLowerCase(),
  );
  return segment ? parseLandingAddress(segment.url)?.origin : fallback;
}

export function getLandingSiteUrl(fallback?: string): string | undefined {
  return segmentSiteUrl(typeof window === 'undefined' ? '' : (window.location.host || window.location.hostname), fallback);
}
