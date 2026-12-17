import { useContext, useMemo, type ReactNode } from 'react';
import { createPath, UNSAFE_NavigationContext as NavigationContext, type To } from 'react-router-dom';
import { findSection, isExternalLandingHref } from '@landing/view/shared/landingPath';

/**
 * Alguns botões da landing (hero e CTA do theme1) chamam `navigate(link)` com o link do JSON,
 * mas o React Router só conhece rotas internas: "https://site.com" vira a rota "/https://site.com".
 * Aqui esses destinos são tratados como nos links do FAQ:
 * - URL externa abre em nova aba;
 * - "#secao" rola até a seção, se ela existir na página.
 */
function handledOutsideRouter(to: To): boolean {
  const path = typeof to === 'string' ? to : createPath(to);

  // O router já resolveu o link como caminho relativo à rota atual.
  const external = path.match(/(?:^|\/)(https?):\/+(.+)$/i);
  if (external && !path.slice(0, external.index).includes('?')) {
    const url = `${external[1]}://${external[2]}`;
    if (isExternalLandingHref(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return true;
    }
  }

  const [pathname, hash] = path.split('#');
  if (hash && (!pathname || pathname.split('?')[0] === window.location.pathname)) {
    const section = findSection(hash);
    if (section) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      return true;
    }
  }
  return false;
}

export function LandingLinkNavigation({ children }: { children: ReactNode }) {
  const context = useContext(NavigationContext);
  const value = useMemo(() => {
    const { navigator } = context;
    return {
      ...context,
      navigator: {
        ...navigator,
        // Repassa ao navigator original, que usa getters para o estado do histórico.
        createHref: (to: To) => navigator.createHref(to),
        go: (delta: number) => navigator.go(delta),
        push: (...args: Parameters<typeof navigator.push>) => {
          if (!handledOutsideRouter(args[0])) navigator.push(...args);
        },
        replace: (...args: Parameters<typeof navigator.replace>) => navigator.replace(...args),
      },
    };
  }, [context]);

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}
