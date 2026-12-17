import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { productPath, type Product } from '../seo/siteSeo';

export const primaryLink = 'inline-flex min-h-12 items-center justify-center rounded-full bg-foreground px-7 py-3 text-sm font-bold text-background transition-opacity hover:opacity-85';
export const secondaryLink = 'inline-flex min-h-12 items-center justify-center rounded-full border border-border px-7 py-3 text-sm font-bold text-foreground transition-colors hover:bg-secondary';

export const Container = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`mx-auto w-full max-w-[1200px] px-6 ${className}`}>{children}</section>
);

export const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">{children}</h2>
);

export function FeatureList({ items }: { items: { title: string; description: string }[] }) {
  return (
    <ul className={`mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 ${items.length % 3 ? '' : 'lg:grid-cols-3'}`}>
      {items.map((item) => (
        <li key={item.title} className="border-t border-border pt-5">
          <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
          <p className="mt-2 leading-relaxed text-muted-foreground">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}

/** Lista compacta de produtos, com link para a página de cada um. */
export function ProductLinks({ products }: { products: Product[] }) {
  return (
    <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.slug}>
          <Link to={productPath(product.slug)} className="flex h-full items-center gap-4 rounded-2xl border border-border p-4 transition-colors hover:bg-secondary">
            <img src={product.logo} alt="" width="44" height="44" loading="lazy" className="h-11 w-11 flex-none rounded-xl" />
            <span>
              <strong className="block text-foreground">{product.name}</strong>
              <span className="text-sm text-muted-foreground">{product.page.category}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CallToAction({ title, description }: { title: string; description: string }) {
  return (
    <Container className="py-20">
      <div className="rounded-3xl bg-secondary px-7 py-12 md:px-14">
        <SectionTitle>{title}</SectionTitle>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-foreground/75">{description}</p>
        <Link to="/contact" className={`${primaryLink} mt-8`}>Falar com a Emminova</Link>
      </div>
    </Container>
  );
}
