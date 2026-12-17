import { parseLandingAddress } from '../landing/landingAddress';

export type LandingDomainSettings = Record<string, { url: string; princialRoute?: string }>;

/** Somente a raiz pertence ao domínio da landing; as demais páginas ficam no sistema principal. */
export function landingDomainTarget(origin: string, host: string, pathname: string, search: string, hash: string, segments: LandingDomainSettings): string | null {
  if (pathname === '/') return null;
  const match = Object.entries(segments).find(([, config]) => parseLandingAddress(config.url)?.host.toLowerCase() === host.toLowerCase());
  if (!match || !match[1].princialRoute?.trim()) return null;
  try {
    const main = parseLandingAddress(match[1].princialRoute);
    if (!main || main.origin === origin) return null;
    const path = pathname === '/register' || pathname === '/register/' ? `/register/${match[0]}` : pathname;
    return new URL(`${path}${search}${hash}`, main.origin).href;
  } catch {
    return null;
  }
}

/** Hosts do sistema principal (`princialRoute`) que não são domínio de landing. */
export function appDomainHosts(segments: LandingDomainSettings): string[] {
  const landingHosts = new Set(Object.values(segments).map((config) => parseLandingAddress(config.url)?.host.toLowerCase()).filter(Boolean));
  const hosts = Object.values(segments)
    .map((config) => (config.princialRoute?.trim() ? parseLandingAddress(config.princialRoute)?.host.toLowerCase() : undefined))
    .filter((host): host is string => Boolean(host) && !landingHosts.has(host));
  return [...new Set(hosts)];
}

/** No domínio do sistema principal a raiz é do app: a landing só existe nos domínios de segmento. */
export function isAppDomain(host: string, segments: LandingDomainSettings): boolean {
  return appDomainHosts(segments).includes(host.toLowerCase());
}
