import { Link } from 'react-router-dom';
import { LandingPageLayout } from '@landing/view/themes/LandingPageLayout';
import { siteContent } from '../seo/siteContent';
import { productPath } from '../seo/siteSeo';
import { CallToAction, Container } from './parts';

export default function ProductsPage() {
  return (
    <LandingPageLayout>
      <Container className="pt-36">
        <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight text-foreground md:text-6xl">{siteContent.productsTitle}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{siteContent.productsDescription}</p>

        <ul className="mt-16 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {siteContent.products.map((product) => (
            <li key={product.slug}>
              <Link to={productPath(product.slug)} className="group block">
                <img
                  src={product.image}
                  alt={`Tela do ${product.name}`}
                  width="1200"
                  height="750"
                  loading="lazy"
                  className="h-auto w-full rounded-2xl border border-border transition-opacity group-hover:opacity-85"
                />
                <div className="mt-5 flex items-center gap-3">
                  <img src={product.logo} alt="" width="40" height="40" loading="lazy" className="h-10 w-10 rounded-xl" />
                  <h2 className="text-2xl font-bold text-foreground group-hover:underline">{product.name}</h2>
                </div>
                <p className="mt-3 leading-relaxed text-muted-foreground">{product.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
      <CallToAction title="Não encontrou o que precisa?" description={siteContent.onDemand.description} />
    </LandingPageLayout>
  );
}
