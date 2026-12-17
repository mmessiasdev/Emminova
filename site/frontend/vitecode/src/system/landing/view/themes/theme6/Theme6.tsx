import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Menu, Plus, X } from "lucide-react";
import { branding } from "@values/config/branding";
import type {
  LandingAction as LandingActionData,
  LandingItem,
  LandingMedia as LandingMediaData,
  LandingSection,
  SectionId,
} from "../../../model/landingTypes";
import { LandingAction } from "../../shared/LandingAction";
import { ThemeToggle } from "../../shared/ThemeToggle";
import { LandingIcon } from "../../shared/LandingIcon";
import { LandingMedia, LandingMediaPolicyProvider, useLandingMediaAttributes } from "../../shared/LandingMedia";
import { LandingVideo } from "../../shared/LandingVideo";
import { HeroSideImage } from "../../shared/HeroSideImage";
import { RotatingHeroTitle } from "../../shared/RotatingHeroTitle";
import { interpolateLandingText } from "../../shared/interpolateLandingText";
import { LandingRichText } from "../../shared/LandingRichText";
import { LandingFaq } from "../../shared/LandingFaq";
import { LandingFeatureGrid, LandingPricingCard, LandingShowcaseRows } from "../../shared/LandingExtraSections";
import { sectionActions, visibleSectionIds } from "../../shared/sectionVisibility";
import { useLandingPerformance } from "../../../controller/performance/LandingPerformanceProvider";
import { landingMotionScale } from "../../../controller/performance/landingPerformance";
import type { LandingShellProps, LandingThemeProps } from "../themeContract";
import { landingPresentationStyle } from "../landingPresentation";
import { useTheme6Motion } from "./useTheme6Motion";
import styles from "./theme6.module.css";

/*
 * theme6 - fintech de alto contraste (referencia visual: meshpay.com).
 * Papel quadriculado, menu preto flutuante, botoes retos em caixa alta, etiquetas com
 * borda, paineis divididos claro/escuro, aneis pontilhados e orbita de icones.
 * Cores so do branding. Sem movimento: tudo estatico e visivel.
 */

const text = (value?: string) => (value ? interpolateLandingText(value) : "");
const sectionText = (value: string | undefined, section: LandingSection) =>
  (value ? interpolateLandingText(value, { totalSteps: section.items.length }) : "");
const pad = (index: number) => String(index + 1).padStart(2, "0");

function Actions({ actions, className = styles.actions }: { actions: LandingActionData[]; className?: string }) {
  if (!actions.length) return null;
  return (
    <div className={className}>
      {actions.map((action) => (
        <LandingAction
          key={`${action.label}-${action.target}`}
          action={action}
          className={action.variant === "primary" ? styles.buttonPrimary : styles.buttonSecondary}
        />
      ))}
    </div>
  );
}

function Tag({ children }: { children: string }) {
  return <span className={styles.tag}>{children}</span>;
}

function Heading({ section, align = "left" }: { section: LandingSection; align?: "left" | "center" }) {
  return (
    <div className={`${styles.heading} ${align === "center" ? styles.headingCenter : ""}`}>
      {section.eyebrow && <Tag>{text(section.eyebrow)}</Tag>}
      {section.title && <h2 data-t6-heading><LandingRichText text={sectionText(section.title, section)} /></h2>}
      {section.description && <p className={styles.lead} data-t6-reveal><LandingRichText text={sectionText(section.description, section)} /></p>}
    </div>
  );
}

/** Anel pontilhado (decorativo) que gira devagar. */
function DottedRing({ className = "" }: { className?: string }) {
  return (
    <svg className={`${styles.ring} ${className}`} viewBox="0 0 200 200" aria-hidden focusable="false">
      <circle cx="100" cy="100" r="92" />
    </svg>
  );
}

// ------------------------------------------------------------------ hero

function HeroMedia({ media }: { media: LandingMediaData }) {
  const presentation = useLandingMediaAttributes();
  if (media.type === "video") {
    return <video {...presentation} src={media.url} poster={media.poster} aria-label={media.alt || undefined} muted playsInline loop />;
  }
  return <img {...presentation} src={media.url} alt={media.alt} loading="eager" decoding="async" />;
}

function Hero({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const media = section.media.primary;
  return (
    <section id="hero" data-section-id="hero" className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          {section.eyebrow && <Tag>{text(section.eyebrow)}</Tag>}
          <RotatingHeroTitle className={styles.heroTitle} html={text(section.title)} words={section.metadata?.rotatingWords} animate={motionAllowed} />
          {section.description && <p className={styles.heroLead}><LandingRichText text={text(section.description)} /></p>}
          <Actions actions={sectionActions(section)} />
        </div>
        <div className={styles.heroVisual}>
          <DottedRing className={styles.heroRing} />
          {section.sideImage ? (
            <div className={styles.device}><HeroSideImage image={section.sideImage} /></div>
          ) : media ? (
            <div className={styles.device}><HeroMedia media={media} /></div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ secoes

function LogoItem({ item, hidden }: { item: LandingItem; hidden: boolean }) {
  const [failed, setFailed] = useState(false);
  const image = item.media?.primary;
  return (
    <li className={styles.logoItem} aria-hidden={hidden || undefined}>
      {image && !failed
        ? <img src={image.url} alt={hidden ? "" : (item.title ?? "")} loading="lazy" onError={() => setFailed(true)} />
        : <span>{text(item.title)}</span>}
    </li>
  );
}

function SocialProof({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  return (
    <section id="socialProof" data-section-id="socialProof" className={styles.logos}>
      {section.title && <div className={styles.logosTitle}><Tag>{text(section.title)}</Tag></div>}
      {motionAllowed ? (
        <div className={styles.marquee}>
          <ul className={styles.marqueeTrack}>
            {section.items.map((item) => <LogoItem key={`${item.id}-a`} item={item} hidden={false} />)}
            {section.items.map((item) => <LogoItem key={`${item.id}-b`} item={item} hidden />)}
          </ul>
        </div>
      ) : (
        <ul className={styles.logoGrid}>{section.items.map((item) => <LogoItem key={item.id} item={item} hidden={false} />)}</ul>
      )}
    </section>
  );
}

/** Como funciona: painel dividido. Esquerda cinza (titulo + lista de passos), direita escura (passo ativo). */
function HowItWorks({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const items = section.items;
  const panel = (item: LandingItem, index: number) => (
    <article key={item.id} className={styles.stackPanel} data-t6-stack-panel data-active={motionAllowed ? undefined : "true"}>
      <span className={styles.stackKicker}>{pad(index)} / {pad(items.length - 1)}</span>
      {item.title && <h3>{text(item.title)}</h3>}
      {item.description && <p>{text(item.description)}</p>}
      {item.media?.primary && <div className={styles.stackMedia}><LandingMedia media={item.media.primary} /></div>}
    </article>
  );
  if (!motionAllowed) {
    return (
      <section id="howItWorks" data-section-id="howItWorks" className={styles.stackStatic}>
        <div className={styles.stackLeftStatic}><Heading section={section} /></div>
        <div className={styles.stackDark}>{items.map(panel)}</div>
      </section>
    );
  }
  return (
    <section id="howItWorks" data-section-id="howItWorks">
      <div className={styles.stackStage} data-t6-stack style={{ "--t6-count": items.length } as CSSProperties}>
        <div className={styles.stackSticky}>
          <div className={styles.stackLeft}>
            <span className={styles.paperGrid} aria-hidden />
            <Heading section={section} />
            <Actions actions={sectionActions(section)} />
            <ol className={styles.stackRows}>
              {items.map((item) => (
                <li key={item.id}>
                  <button type="button" className={styles.stackRow} data-t6-stack-row>{text(item.title)}</button>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.stackDark}>
            <span className={styles.darkGrid} aria-hidden />
            <div className={styles.stackPanels}>{items.map(panel)}</div>
          </div>
          {/* Trilha de progresso na divisa dos dois paineis. */}
          <div className={styles.stackRail} aria-hidden>
            <span className={styles.stackRailFill} />
            {items.map((item, index) => (
              <span
                key={item.id}
                className={styles.stackRailDot}
                style={{ top: `${(index / Math.max(1, items.length - 1)) * 100}%` }}
                data-t6-rail-dot
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Produtos: fileira de cards cinza com imagem em cima e texto embaixo. */
function Products({ section }: { section: LandingSection }) {
  return (
    <section id="products" data-section-id="products" className={styles.section}>
      <Heading section={section} align="center" />
      <div className={styles.cards}>
        {section.items.map((item, index) => (
          <article key={item.id} className={styles.card} data-t6-reveal>
            {item.media?.primary && <div className={styles.cardImage}><LandingMedia media={item.media.primary} /></div>}
            <span className={styles.cardIndex}>{pad(index)}</span>
            {item.title && <h3>{text(item.title)}</h3>}
            {item.description && <p>{text(item.description)}</p>}
            {item.tags?.length ? <ul className={styles.cardTags}>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
            <Actions actions={item.actions ?? []} />
          </article>
        ))}
      </div>
      <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

/** Beneficios: titulos grandes; o que passa pelo centro da tela ganha o degrade da marca. */
function Benefits({ section }: { section: LandingSection }) {
  return (
    <section id="benefits" data-section-id="benefits" className={styles.benefitsBand}>
      <div className={styles.section}>
        <Heading section={section} />
        <ol className={styles.benefitList}>
          {section.items.map((item, index) => (
            <li key={item.id} className={styles.benefit} data-t6-benefit>
              <span className={styles.benefitIndex}>{pad(index)}</span>
              <div>
                <h3 className={styles.benefitTitle}>{text(item.title)}</h3>
                {item.description && <p>{text(item.description)}</p>}
              </div>
              {item.icon && <span className={styles.benefitIcon}><LandingIcon name={item.icon} /></span>}
            </li>
          ))}
        </ol>
        <Actions actions={sectionActions(section)} />
      </div>
    </section>
  );
}

/** Depoimentos: faixa na cor primaria com os depoimentos em cards de borda. */
function Testimonials({ section }: { section: LandingSection }) {
  return (
    <section id="testimonials" data-section-id="testimonials" className={styles.primaryBand}>
      <div className={styles.section}>
        <Heading section={section} align="center" />
        <div className={styles.quotes}>
          {section.items.map((item) => (
            <figure key={item.id} className={styles.quote} data-t6-reveal>
              {item.quote && <blockquote>{text(item.quote)}</blockquote>}
              <figcaption>
                <strong>{text(item.name)}</strong>
                {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).map(text).join(" · ")}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function SolutionVideo({ section }: { section: LandingSection }) {
  const media = section.media.primary;
  if (!media) return null;
  return (
    <section id="solutionVideo" data-section-id="solutionVideo" className={styles.videoSection}>
      <span className={styles.videoGlow} data-t6-grow aria-hidden />
      <div className={styles.section}>
        <Heading section={section} align="center" />
        <div className={styles.video} data-t6-reveal><LandingVideo media={media} /></div>
      </div>
    </section>
  );
}

/** Sobre: painel dividido escuro (texto) / cinza (imagem com aneis pontilhados). */
function AboutUs({ section }: { section: LandingSection }) {
  const socialLinks = Array.isArray(section.metadata?.socialLinks)
    ? (section.metadata?.socialLinks as { label?: string; url?: string }[])
      .filter((link) => link.label && link.url)
      .map((link) => ({ label: link.label!, target: link.url!, kind: "href" as const, variant: "secondary" as const, blank: true }))
    : [];
  return (
    <section id="aboutUs" data-section-id="aboutUs" className={styles.split}>
      <div className={styles.splitDark}>
        <div className={styles.splitCopy}>
          {section.eyebrow && <Tag>{text(section.eyebrow)}</Tag>}
          {section.title && <h2 data-t6-heading>{sectionText(section.title, section)}</h2>}
          {section.description && <p data-t6-reveal>{sectionText(section.description, section)}</p>}
          <Actions actions={socialLinks.length ? socialLinks : sectionActions(section)} className={styles.chips} />
        </div>
      </div>
      <div className={styles.splitLight}>
        <DottedRing className={styles.splitRingA} />
        <DottedRing className={styles.splitRingB} />
        {section.media.primary && <div className={styles.splitMedia} data-t6-reveal><LandingMedia media={section.media.primary} /></div>}
      </div>
    </section>
  );
}

function Download({ section }: { section: LandingSection }) {
  const stores = [
    branding.appStoreUrl?.trim() && { label: "App Store", target: branding.appStoreUrl.trim(), kind: "href" as const, variant: "primary" as const, blank: true },
    branding.playStoreUrl?.trim() && { label: "Google Play", target: branding.playStoreUrl.trim(), kind: "href" as const, variant: "secondary" as const, blank: true },
  ].filter(Boolean) as LandingActionData[];
  return (
    <section id="download" data-section-id="download" className={styles.section}>
      <Heading section={section} align="center" />
      <Actions actions={[...stores, ...sectionActions(section)]} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

// Icones nas laterais e no alto, sem cruzar o texto central.
const ORBIT = [
  { left: "9%", top: "26%", depth: 1.3, size: 80 },
  { left: "21%", top: "6%", depth: 0.8, size: 64 },
  { left: "20%", top: "54%", depth: 1.1, size: 72 },
  { left: "80%", top: "8%", depth: 0.7, size: 64 },
  { left: "79%", top: "50%", depth: 1.2, size: 80 },
  { left: "92%", top: "26%", depth: 0.9, size: 64 },
];

/** CTA: arcos pontilhados com icones (dos beneficios) orbitando e chamada central. */
function Cta({ section, icons }: { section: LandingSection; icons: string[] }) {
  return (
    <section id="cta" data-section-id="cta" className={styles.orbitSection}>
      <svg className={styles.orbitArcs} viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden focusable="false">
        {[180, 300, 420, 540].map((r) => <ellipse key={r} cx="600" cy="420" rx={r} ry={r * 0.78} />)}
      </svg>
      {icons.length > 0 && ORBIT.map((spot, index) => (
        <span
          key={index}
          className={styles.orbitItem}
          style={{ left: spot.left, top: spot.top, width: spot.size, height: spot.size }}
          data-t6-orbit-item
          data-depth={spot.depth}
          aria-hidden
        >
          <LandingIcon name={icons[index % icons.length]} />
        </span>
      ))}
      <div className={styles.orbitCopy}>
        {section.eyebrow && <Tag>{text(section.eyebrow)}</Tag>}
        {section.title && <h2 data-t6-heading>{sectionText(section.title, section)}</h2>}
        {section.description && <p className={styles.lead}>{sectionText(section.description, section)}</p>}
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </div>
    </section>
  );
}

/** Perguntas frequentes: painel dividido (titulo no papel cinza, perguntas em linhas com "+" quadrado). */
function Faq({ section }: { section: LandingSection }) {
  return (
    <section id="faq" data-section-id="faq" className={styles.faqSplit}>
      <div className={styles.faqAside}>
        <span className={styles.paperGrid} aria-hidden />
        <Heading section={section} />
        <Actions actions={sectionActions(section)} />
      </div>
      <div className={styles.faqMain} data-t6-reveal>
        <LandingFaq items={section.items} classes={{ list: styles.faqList, item: styles.faqItem, question: styles.faqQuestion, answer: styles.faqAnswer, answerInner: styles.faqAnswerInner, icon: styles.faqIcon }} icon={<Plus size={18} />} numbered numberClassName={styles.faqNumber} />
      </div>
    </section>
  );
}

/** Showcase: telas da plataforma em linhas alternadas. */
function Showcase({ section }: { section: LandingSection }) {
  return (
    <section id="showcase" data-section-id="showcase" className={styles.section}>
      <Heading section={section} align="center" />
      <LandingShowcaseRows items={section.items} classes={{ list: styles.showcaseList, row: styles.showcaseRow, media: styles.showcaseMedia, copy: styles.showcaseCopy, number: styles.showcaseNumber, label: styles.showcaseLabel }} reveal={{ "data-t6-reveal": "" }} />
    </section>
  );
}

/** Recursos avancados: grade com icones e numeros de destaque. */
function TechFeatures({ section }: { section: LandingSection }) {
  return (
    <section id="techFeatures" data-section-id="techFeatures" className={styles.featBand}>
      <div className={styles.section}>
        <Heading section={section} />
        <LandingFeatureGrid section={section} classes={{ grid: styles.featGrid, item: styles.featItem, icon: styles.featIcon, stats: styles.featStats, stat: styles.featStat, statValue: styles.featStatValue, statLabel: styles.featStatLabel }} reveal={{ "data-t6-reveal": "" }} />
      </div>
    </section>
  );
}

/** Planos: cartao do plano com preco, recursos incluidos e chamada. */
function Pricing({ section }: { section: LandingSection }) {
  return (
    <section id="pricing" data-section-id="pricing" className={styles.priceBand}>
      <span className={styles.paperGrid} aria-hidden />
      <div className={styles.section}>
        <Heading section={section} align="center" />
        <div className={styles.priceWrap}>
          <LandingPricingCard section={section} classes={{ card: styles.priceCard, badge: styles.priceBadge, name: styles.priceName, description: styles.priceDesc, priceRow: styles.priceRow, price: styles.priceValue, period: styles.pricePeriod, note: styles.priceNote, cta: `${styles.buttonPrimary} ${styles.priceCta}`, features: styles.priceFeatures, feature: styles.priceFeature, check: styles.priceCheck, footer: styles.priceFooter, footerLink: styles.priceFooterLink }} reveal={{ "data-t6-reveal": "" }} />
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ tema

export function Theme6({ content, configuration }: LandingThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { motionAllowed, motionIntensity } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);
  const icons = content.benefits.items.map((item) => item.icon).filter((icon): icon is string => Boolean(icon));

  useTheme6Motion(rootRef, motionAllowed, motionIntensity);

  const render = (id: SectionId) => {
    const section = content[id];
    switch (id) {
      case "hero": return <Hero key={id} section={section} motionAllowed={motionAllowed} />;
      case "socialProof": return <SocialProof key={id} section={section} motionAllowed={motionAllowed} />;
      case "howItWorks": return <HowItWorks key={id} section={section} motionAllowed={motionAllowed} />;
      case "products": return <Products key={id} section={section} />;
      case "benefits": return <Benefits key={id} section={section} />;
      case "testimonials": return <Testimonials key={id} section={section} />;
      case "solutionVideo": return <SolutionVideo key={id} section={section} />;
      case "aboutUs": return <AboutUs key={id} section={section} />;
      case "download": return <Download key={id} section={section} />;
      case "faq": return <Faq key={id} section={section} />;
      case "showcase": return <Showcase key={id} section={section} />;
      case "techFeatures": return <TechFeatures key={id} section={section} />;
      case "pricing": return <Pricing key={id} section={section} />;
      case "cta": return <Cta key={id} section={section} icons={icons} />;
      default: return null;
    }
  };

  return (
    <Theme6Shell content={content} configuration={configuration} rootRef={rootRef}>
      {ordered.map(render)}
    </Theme6Shell>
  );
}

/** Invólucro do tema (fundo, header, footer). `page` = páginas avulsas (/help, /contact...). */
export function Theme6Shell({ content, configuration, rootRef, page = false, children }: LandingShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { motionAllowed, motionIntensity } = useLandingPerformance();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <LandingMediaPolicyProvider policy={configuration.media}>
      <div
        ref={rootRef}
        className={styles.root}
        data-landing-theme="theme6"
        data-landing-page={page ? "true" : undefined}
        data-t6-motion={motionAllowed && !page ? "on" : "off"}
        style={{
          ...landingPresentationStyle(configuration),
          "--motion-scale": landingMotionScale[motionIntensity],
        } as CSSProperties}
      >
        <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""} ${menuOpen ? styles.headerOpen : ""}`}>
          <div className={styles.bar}>
            <a className={styles.brand} href="/" aria-label={branding.name}>
              <img src={branding.logo} alt="" />
              <span>{branding.name}</span>
            </a>
            <nav className={styles.nav} aria-label="Navegacao principal">
              {content.header.navLinks.map((action) => <LandingAction key={action.label} action={action} onNavigate={closeMenu} />)}
            </nav>
            <div className={styles.navActions}>
              {content.header.showChangeTheme && <ThemeToggle />}
              {Object.values(content.header.actions).filter(Boolean).map((action) => (
                <LandingAction
                  key={action!.label}
                  action={action!}
                  onNavigate={closeMenu}
                  className={action!.variant === "primary" ? styles.buttonAccent : styles.navLink}
                />
              ))}
            </div>
            <button
              type="button"
              className={styles.menuButton}
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <main className={page ? `${styles.main} ${styles.page}` : styles.main}>{children}</main>

        <footer className={styles.footer}>
          <span className={styles.footerPattern} aria-hidden />
          <div className={styles.footerTop}>
            <span className={styles.footerBadge}><img src={branding.logo} alt="" /></span>
            {content.header.actions.primary && (
              <LandingAction action={content.header.actions.primary} className={styles.footerCta} />
            )}
          </div>
          <div className={styles.footerGrid}>
            {content.footer.columns.map((column) => (
              <div key={column.title} className={styles.footerColumn}>
                <h3>{column.title}</h3>
                {column.links.map((action) => <LandingAction key={`${action.label}-${action.target}`} action={action} />)}
              </div>
            ))}
          </div>
          <div className={styles.footerBottom}>
            <span>{text(content.footer.copyright)}</span>
            <div>{content.footer.links.map((action) => <LandingAction key={action.label} action={action} />)}</div>
          </div>
        </footer>
      </div>
    </LandingMediaPolicyProvider>
  );
}
