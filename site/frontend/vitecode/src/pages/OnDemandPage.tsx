import { Link } from 'react-router-dom';
import { LandingPageLayout } from '@landing/view/themes/LandingPageLayout';
import { branding } from '@values/config/branding';
import onDemand from '@values/data/on-demand.json';
import { siteContent } from '../seo/siteContent';
import { CallToAction, Container, FeatureList, primaryLink, ProductLinks, secondaryLink, SectionTitle } from './parts';

export default function OnDemandPage() {
  return (
    <LandingPageLayout>
      <Container className="pt-36">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight text-foreground md:text-6xl">{onDemand.title}</h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{onDemand.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact" className={primaryLink}>Pedir proposta</Link>
              <a href={branding.contact.whatsappLink} target="_blank" rel="noopener" className={secondaryLink}>Chamar no WhatsApp</a>
            </div>
          </div>
          <img src={onDemand.image} alt={onDemand.imageAlt} width="750" height="500" className="h-auto w-full rounded-2xl" />
        </div>
      </Container>

      <Container className="pt-24">
        <SectionTitle>{onDemand.servicesTitle}</SectionTitle>
        <FeatureList items={onDemand.services} />
      </Container>

      <Container className="pt-24">
        <SectionTitle>{onDemand.startTitle}</SectionTitle>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{onDemand.startDescription}</p>
        <ProductLinks products={siteContent.products} />
      </Container>

      <CallToAction title={onDemand.ctaTitle} description={onDemand.ctaDescription} />
    </LandingPageLayout>
  );
}
