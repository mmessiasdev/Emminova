import { ContactForm } from '@landing/view/components/landing/ContactForm';
import { LandingPageLayout } from '@landing/view/themes/LandingPageLayout';
import { branding } from '@values/config/branding';
import { Container, secondaryLink } from './parts';

/** Contato da Emminova. A página equivalente da landing tem texto fixo de gerenciador de telas. */
export default function ContactPage() {
  return (
    <LandingPageLayout>
      <Container className="pb-14 pt-36">
        <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight text-foreground md:text-6xl">Fale com a Emminova</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Tire dúvidas sobre nossas soluções ou conte o que sua empresa precisa: software sob medida ou consultoria de ERP, cibersegurança, TI e IA.
        </p>
        <a href={branding.contact.whatsappLink} target="_blank" rel="noopener" className={`${secondaryLink} mt-8`}>Chamar no WhatsApp</a>
      </Container>
      {/* <Container className="pb-28">
        <ContactForm />
      </Container> */}
    </LandingPageLayout>
  );
}
