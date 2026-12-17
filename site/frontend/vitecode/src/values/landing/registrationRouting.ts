import {
  branding,
  defaultLandingSchematicVariant,
  type LandingSchematicVariant,
} from '../config/branding';
import { parseLandingAddress } from '../landing/landingAddress';

type SegmentRoutes = Record<string, {
  url: string;
  loginRoute?: string;
  primaryButtomHeader?: string;
  schematic?: LandingSchematicVariant;
}>;

export const APP_ORIGIN = 'https://emmiplay.emminova.com';

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pathnameOf = (route: string) => {
  try {
    const { pathname } = new URL(route, 'http://landing.local');
    return pathname.replace(/\/+$/, '') || '/';
  } catch {
    return route;
  }
};

export function navigateLandingTarget(target: string, navigate: (path: string) => void, open: (url: string) => void = (url) => (globalThis as unknown as { location: { assign: (target: string) => void } }).location.assign(url)): void {
  if (/^https?:\/\//i.test(target)) open(target);
  else navigate(target);
}

export function landingSegmentForHost(host: string, segments: Record<string, { url: string }>): string | undefined {
  return Object.entries(segments).find(([, value]) =>
    parseLandingAddress(value.url)?.host.toLowerCase() === host.toLowerCase(),
  )?.[0];
}

/** Esquema do hero declarado no branding para o domínio atual; fora deles, o padrão. */
export function schematicVariantForHost(host: string, segments: SegmentRoutes = branding.url_landing_types): LandingSchematicVariant {
  const configured = Object.values(segments).find(
    (value) => parseLandingAddress(value.url)?.host.toLowerCase() === host.toLowerCase(),
  )?.schematic;
  return configured ?? defaultLandingSchematicVariant;
}

export function centralAuthTarget(origin: string, host: string, pathname: string, search: string, hash: string, segments: SegmentRoutes): string | null {
  const source = landingSegmentForHost(host, segments);
  if (!source) return null;
  const { loginRoute, primaryButtomHeader } = defaultAuthRoutes();
  const loginPath = pathnameOf(loginRoute);
  const signupPath = pathnameOf(primaryButtomHeader);
  const current = pathname.replace(/\/+$/, '') || '/';
  const isLogin = current === loginPath;
  const isSignup = current === signupPath || current === `${signupPath}/${source}`;
  const path = current === signupPath ? `${signupPath}/${source}` : pathname;
  const configured = isLogin
    ? segments[source].loginRoute
    : isSignup ? segments[source].primaryButtomHeader : undefined;
  try {
    const target = new URL(configured?.trim() || path, APP_ORIGIN);
    if (!['http:', 'https:'].includes(target.protocol)) return null;
    if (search && !target.search) target.search = search;
    if (hash && !target.hash) target.hash = hash;
    return target.href === `${origin}${pathname}${search}${hash}` ? null : target.href;
  } catch {
    return null;
  }
}

type AuthRouteKind = 'loginRoute' | 'primaryButtomHeader';

/** Rotas padrão (fora dos domínios de segmento): `branding.loginRoute` e `branding.primaryButtomHeader`. */
export const defaultAuthRoutes = (): Record<AuthRouteKind, string> => ({
  loginRoute: branding.loginRoute?.trim() || '/login',
  primaryButtomHeader: branding.primaryButtomHeader?.trim() || '/signup',
});

/**
 * Normaliza apenas links de autenticação; URLs externas de terceiros permanecem intactas.
 *
 * - Em um domínio de segmento (`segment` definido): referências como `fiber.loginRoute` usam o
 *   destino configurado em `url_landing_types`, e as rotas padrão de auth seguem o segmento.
 * - Fora deles (`segment` indefinido): tudo usa as rotas padrão do `branding` — nenhuma URL de
 *   segmento nem endereço absoluto de produção.
 */
export function rewriteLandingAuthLinks(value: unknown, segment: string | undefined, absolute: boolean, segments: SegmentRoutes = branding.url_landing_types, rewriteRoutes = true, defaults: Record<AuthRouteKind, string> = defaultAuthRoutes()): unknown {
  const loginPath = pathnameOf(defaults.loginRoute);
  const signupPath = pathnameOf(defaults.primaryButtomHeader);
  const segmentNames = Object.keys(segments).map(escapeRegExp).join('|');
  const segmentGroup = segmentNames ? `(?:\\/(?<segment>${segmentNames}))?` : '';
  const routePattern = new RegExp(`^(?<route>${escapeRegExp(signupPath)}|${escapeRegExp(loginPath)})${segmentGroup}(?<query>\\?[^#]*)?(?<hash>#.*)?$`);
  const rewrite = (value: unknown, key?: string): unknown => {
    if (typeof value === 'string') {
      const reference = value.match(/^(?:url_landing_types\.)?(?:([a-zA-Z0-9_-]+)\.)?(loginRoute|primaryButtomHeader)$/);
      if (reference) {
        const kind = reference[2] as AuthRouteKind;
        const targetSegment = reference[1] ?? segment;
        const configured = targetSegment ? segments[targetSegment]?.[kind]?.trim() : undefined;
        if (configured) return configured;
        return targetSegment ? value : defaults[kind];
      }
      if (!rewriteRoutes) return value;
      if (!key || !['path', 'link', 'href', 'target', 'cta_link'].includes(key)) return value;
      let path = value === 'primaryButtomHeader' ? signupPath : value === 'loginRoute' ? loginPath : value;
      if (/^https?:\/\//i.test(value)) {
        try {
          const parsed = new URL(value);
          if (parsed.origin !== APP_ORIGIN) return value;
          path = parsed.pathname + parsed.search + parsed.hash;
        } catch { return value; }
      }
      const match = path.match(routePattern);
      if (!match?.groups) return value;
      const isLogin = match.groups.route === loginPath;
      if (isLogin && match.groups.segment) return value;
      const configured = segment ? (isLogin ? segments[segment]?.loginRoute : segments[segment]?.primaryButtomHeader)?.trim() : undefined;
      const suffix = `${match.groups.query || ''}${match.groups.hash || ''}`;
      if (configured) return `${configured}${suffix}`;
      const destination = isLogin ? loginPath : signupPath;
      return `${absolute ? APP_ORIGIN : ''}${destination}${suffix}`;
    }
    if (Array.isArray(value)) {
      const mapped = value.map((item) => rewrite(item));
      return mapped.every((item, index) => item === value[index]) ? value : mapped;
    }
    if (value && typeof value === 'object') {
      let changed = false;
      const entries = Object.entries(value).map(([key, item]) => {
        const next = rewrite(item, key);
        if (next !== item) changed = true;
        return [key, next];
      });
      return changed ? Object.fromEntries(entries) : value;
    }
    return value;
  };
  return rewrite(value);
}
