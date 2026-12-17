import { Link, Navigate, useParams } from 'react-router-dom';
import { LandingPageLayout } from '@landing/view/themes/LandingPageLayout';
import { siteContent } from '../seo/siteContent';
import { PRODUCTS_PATH } from '../seo/siteSeo';
import { CallToAction, Container, FeatureList, primaryLink, ProductLinks, secondaryLink, SectionTitle } from './parts';

export default function ProductPage() {
  const { slug } = useParams();
  const product = siteContent.products.find((item) => item.slug === slug);
  if (!product) return <Navigate to={PRODUCTS_PATH} replace />;

  const { name, page } = product;
  return (
    <LandingPageLayout>
      <Container className="pt-32">
        <nav aria-label="Você está em" className="text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Início</Link>
          <span aria-hidden> / </span>
          <Link to={PRODUCTS_PATH} className="hover:text-foreground">Produtos</Link>
          <span aria-hidden> / </span>
          <span aria-current="page" className="text-foreground">{name}</span>
        </nav>

        <div className="mt-10 grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="text-foreground">
              <span className="flex items-center gap-4 text-2xl font-bold">
                <img src={product.logo} alt="" width="56" height="56" className="h-14 w-14 rounded-2xl" />
                {name}
              </span>
              <span className="sr-only">: </span>
              <span className="mt-6 block text-balance text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">{page.headline}</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{page.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={product.link} target="_blank" rel="noopener" className={primaryLink}>Acessar o {name}</a>
              {product.documentationUrl && (
                <a href={product.documentationUrl} target="_blank" rel="noopener" className={secondaryLink}>Ver documentação</a>
              )}
            </div>
          </div>
          <img
            src={product.image}
            alt={`Tela do ${name}, produto de ${page.category.toLowerCase()} da Emminova`}
            width="1200"
            height="750"
            className="h-auto w-full rounded-2xl border border-border"
          />
        </div>
      </Container>

      <Container className="pt-24">
        <SectionTitle>O que o {name} faz</SectionTitle>
        <FeatureList items={page.features} />
      </Container>

      <Container className="pt-24">
        <SectionTitle>Para quem é</SectionTitle>
        <ul className="mt-8 grid gap-x-12 sm:grid-cols-2">
          {page.audience.map((item) => (
            <li key={item} className="border-t border-border py-4 text-lg text-foreground">{item}</li>
          ))}
        </ul>
      </Container>

      <CallToAction
        title={`Precisa de algo além do ${name}?`}
        description="A Emminova também desenvolve software sob demanda: novos módulos, integrações ou um sistema inteiro para a sua empresa."
      />

      <Container className="pb-28">
        <SectionTitle>Outros produtos da Emminova</SectionTitle>
        <ProductLinks products={siteContent.products.filter((item) => item !== product)} />
      </Container>
    </LandingPageLayout>
  );
}
