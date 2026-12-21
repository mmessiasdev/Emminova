import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { findSeoPage, jsonLd } from '@landing/seo/seoCore';
import { applySeo, seoConfig, siteUrl } from '@landing/seo/seoRuntime';
import { siteContent } from './siteContent';
import { siteStructuredData } from './siteSeo';

/** Mantém título, descrição, canonical e dados estruturados corretos na navegação interna. */
export function PageSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Rotas desconhecidas mostram a página inicial, então usam o SEO dela.
    // (O syncSeo da landing leria o SEO de "/" nas rotas de serviço; aqui cada rota tem o seu.)
    const path = findSeoPage(seoConfig, pathname) ? pathname : '/';
    applySeo(findSeoPage(seoConfig, path)!);

    siteStructuredData(path, seoConfig, siteUrl, siteContent).forEach((item) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-jsonld', '');
      script.textContent = jsonLd(item);
      document.head.appendChild(script);
    });
  }, [pathname]);

  return null;
}
