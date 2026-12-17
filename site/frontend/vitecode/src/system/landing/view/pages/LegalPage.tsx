import { LandingPageLayout } from '@landing/view/themes/LandingPageLayout';
import { interpolateLandingText } from '@landing/view/shared/interpolateLandingText';

/**
 * Pagina juridica generica (termos, privacidade...). Todo o texto vem de um JSON em
 * values/data, com variaveis de marca ({brandingName}, {branding.contact.email}) e
 * `{contactEmail}` no texto para o e-mail de contato do proprio documento.
 */
export interface LegalDocument {
  brand?: string;
  title: string;
  lastUpdated?: string;
  contactEmail?: string;
  sections: { title: string; paragraphs: string[] }[];
}

const text = (value?: string) => (value ? interpolateLandingText(value) : '');

export function LegalPage({ document }: { document: LegalDocument }) {
  const email = text(document.contactEmail);
  return (
    <LandingPageLayout>
      <article className="mx-auto max-w-4xl px-6 pb-32 pt-12">
        {document.brand && <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{text(document.brand)}</p>}
        <h1 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">{text(document.title)}</h1>
        {document.lastUpdated && <p className="mt-5 text-sm text-muted-foreground">Última atualização: {text(document.lastUpdated)}</p>}

        <div className="mt-12 space-y-10 text-base leading-8 text-muted-foreground">
          {document.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl font-bold text-foreground">{text(section.title)}</h2>
              {section.paragraphs.map((paragraph) => {
                const [before, ...rest] = text(paragraph).split('{contactEmail}');
                return (
                  <p key={paragraph} className="mt-3">
                    {before}
                    {rest.map((after, index) => (
                      <span key={index}>
                        {email && <a className="text-primary underline" href={`mailto:${email}`}>{email}</a>}
                        {after}
                      </span>
                    ))}
                  </p>
                );
              })}
            </section>
          ))}
        </div>
      </article>
    </LandingPageLayout>
  );
}
