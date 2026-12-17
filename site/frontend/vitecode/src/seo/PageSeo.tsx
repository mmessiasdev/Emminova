import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { jsonLd } from '@landing/seo/seoCore';
import { seoConfig, siteUrl, syncSeo } from '@landing/seo/seoRuntime';
import { siteContent } from './siteContent';
import { siteStructuredData } from './siteSeo';

/** Mantém título, descrição, canonical e dados estruturados corretos na navegação interna. */
export function PageSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Rotas desconhecidas mostram a página inicial, então usam o SEO dela.
    const path = syncSeo(pathname) ? pathname : '/';
    if (path !== pathname) syncSeo(path);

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
