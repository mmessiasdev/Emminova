import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { ArrowDown, Menu, Plus, X } from "lucide-react";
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
import { interpolateLandingText } from "../../shared/interpolateLandingText";
import { LandingRichText } from "../../shared/LandingRichText";
import { LandingVideo } from "../../shared/LandingVideo";
import { HeroSideImage } from "../../shared/HeroSideImage";
import { RotatingHeroTitle } from "../../shared/RotatingHeroTitle";
import { LandingFaq } from "../../shared/LandingFaq";
import { LandingFeatureGrid, LandingPricingCard, LandingShowcaseRows } from "../../shared/LandingExtraSections";
import { sectionActions, visibleSectionIds } from "../../shared/sectionVisibility";
import { useLandingPerformance } from "../../../controller/performance/LandingPerformanceProvider";
import { landingMotionScale } from "../../../controller/performance/landingPerformance";
import type { LandingShellProps, LandingThemeProps } from "../themeContract";
import { useTheme2Motion } from "./useTheme2Motion";
import { landingPresentationStyle } from "../landingPresentation";
import styles from "./theme2.module.css";

const text = (value?: string) => (value ? interpolateLandingText(value) : "");
const pad = (index: number) => String(index + 1).padStart(2, "0");
/** Texto de secao com variaveis como {totalSteps} (quantidade de itens). */
const sectionText = (value: string | undefined, section: LandingSection) =>
  (value ? interpolateLandingText(value, { totalSteps: section.items.length }) : "");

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

function Heading({ section, align = "left" }: { section: LandingSection; align?: "left" | "center" }) {
  return (
    <div className={`${styles.heading} ${align === "center" ? styles.headingCenter : ""}`}>
      {section.eyebrow && <span className={styles.eyebrow} data-t2-eyebrow>{text(section.eyebrow)}</span>}
      {section.title && <h2 data-t2-heading><LandingRichText text={sectionText(section.title, section)} /></h2>}
      <span className={styles.rule} data-t2-rule aria-hidden />
      {section.description && <p className={styles.lead}><LandingRichText text={sectionText(section.description, section)} /></p>}
    </div>
  );
}

// ------------------------------------------------------------------ hero

/** Fundo do hero: imagem hoje; mp4/webm no futuro (autoplay so com movimento liberado). */
function HeroBackground({ media, motionAllowed }: { media: LandingMediaData; motionAllowed: boolean }) {
  const presentation = useLandingMediaAttributes();
  if (media.type === "video") {
    if (!motionAllowed && media.poster) return <img {...presentation} className={styles.heroBg} src={media.poster} alt={media.alt} />;
    return (
      <video
        {...presentation}
        className={styles.heroBg}
        src={media.url}
        poster={media.poster}
        aria-label={media.alt || undefined}
        autoPlay={motionAllowed}
        loop
        muted
        playsInline
        preload={motionAllowed ? "auto" : "metadata"}
      />
    );
  }
  return <img {...presentation} className={styles.heroBg} src={media.url} alt={media.alt} loading="eager" decoding="async" />;
}

/** `text_align` do hero.json: left (padrao), center ou right. */
const HERO_ALIGN: Record<string, string> = {
  center: styles.heroAlignCenter,
  right: styles.heroAlignRight,
};

function Hero({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const media = section.media.primary;
  const align = HERO_ALIGN[String(section.metadata?.textAlign ?? "").trim().toLowerCase()] ?? "";
  return (
    <section
      id="hero"
      data-section-id="hero"
      data-t2-hero
      className={`${styles.hero} ${media ? styles.heroWithMedia : styles.heroPlain} ${align}`}
    >
      {media && (
        <div className={styles.heroMediaFrame} aria-hidden={media.type === "video" ? true : undefined}>
          <div className={styles.heroMedia} data-t2-hero-media>
            <HeroBackground media={media} motionAllowed={motionAllowed} />
          </div>
          {/* `wallpaper_overlay_opacity` no hero.json controla a forca da sombra (padrao: 1). */}
          <div
            className={styles.heroShade}
            style={typeof section.metadata?.wallpaperOverlayOpacity === "number" ? { opacity: section.metadata.wallpaperOverlayOpacity } : undefined}
          />
        </div>
      )}
      <div className={`${styles.heroCopy} ${section.sideImage ? styles.heroSplit : ""}`} data-t2-hero-copy>
        <div className={styles.heroText}>
          {section.eyebrow && <span className={styles.eyebrow} data-t2-hero-fade>{text(section.eyebrow)}</span>}
          <RotatingHeroTitle data-t2-hero-title html={text(section.title)} words={section.metadata?.rotatingWords} animate={motionAllowed} />
          <div className={styles.heroFooter}>
            {section.description && <p data-t2-hero-fade><LandingRichText text={text(section.description)} /></p>}
            <div data-t2-hero-fade><Actions actions={sectionActions(section)} /></div>
          </div>
        </div>
        {/* Imagem lateral com passos (side_image no hero.json). */}
        {section.sideImage && <div className={styles.heroSide} data-t2-hero-fade><HeroSideImage image={section.sideImage} /></div>}
      </div>
      <span className={styles.scrollCue} aria-hidden><ArrowDown size={16} /></span>
    </section>
  );
}

// ------------------------------------------------------------------ secoes

/** Logo da empresa; sem imagem (ou se ela falhar), mostra o nome. */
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
  const logo = (item: LandingItem, hidden = false) => (
    <LogoItem key={`${item.id}-${hidden ? "copy" : "main"}`} item={item} hidden={hidden} />
  );
  return (
    <section id="socialProof" data-section-id="socialProof" className={styles.logos}>
      {section.title && <p className={styles.logosTitle} data-t2-eyebrow>{text(section.title)}</p>}
      {motionAllowed ? (
        <div className={styles.marquee}>
          <ul className={styles.marqueeTrack}>
            {section.items.map((item) => logo(item))}
            {section.items.map((item) => logo(item, true))}
          </ul>
        </div>
      ) : (
        <ul className={styles.logoGrid}>{section.items.map((item) => logo(item))}</ul>
      )}
    </section>
  );
}

function Products({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  return (
    <section id="products" data-section-id="products" className={styles.section}>
      <Heading section={section} />
      <div className={`${styles.stack} ${motionAllowed ? styles.stackSticky : ""}`} data-t2-stack>
        {section.items.map((item, index) => (
          <article
            key={item.id}
            className={styles.stackCard}
            data-t2-stack-card
            style={{ "--t2-stack-index": index } as CSSProperties}
          >
            <div className={styles.stackBody} data-t2-stack-body>
              <div className={styles.stackCopy}>
                <span className={styles.index}>{pad(index)}</span>
                {item.title && <h3>{text(item.title)}</h3>}
                {item.description && <p>{text(item.description)}</p>}
                {item.tags?.length ? <ul className={styles.tags}>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
                <Actions actions={item.actions ?? []} />
              </div>
              {item.media?.primary && <div className={styles.stackMedia}><LandingMedia media={item.media.primary} /></div>}
              <span className={styles.stackShade} data-t2-stack-shade aria-hidden />
            </div>
          </article>
        ))}
      </div>
      <Actions actions={sectionActions(section)} />
    </section>
  );
}

function HowItWorks({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const hasMedia = section.items.some((item) => item.media?.primary);
  const pinned = motionAllowed && hasMedia;
  return (
    <section id="howItWorks" data-section-id="howItWorks" className={styles.section}>
      <Heading section={section} />
      <div className={`${styles.steps} ${pinned ? styles.stepsPinned : ""}`} data-t2-steps>
        {pinned && (
          <div className={styles.stepsMediaColumn}>
            <div className={styles.stepsMediaSticky}>
              {section.items.map((item, index) => item.media?.primary && (
                <div key={item.id} className={styles.stepMedia} data-t2-step-media data-active={String(index === 0)}>
                  <LandingMedia media={item.media.primary} />
                </div>
              ))}
            </div>
          </div>
        )}
        <ol className={styles.stepList}>
          {pinned && <span className={styles.stepsProgress} data-t2-steps-progress aria-hidden />}
          {section.items.map((item, index) => (
            <li key={item.id} className={styles.step} data-t2-step data-active={String(!pinned || index === 0)}>
              <span className={styles.index}>{pad(index)}</span>
              <div>
                {item.title && <h3>{text(item.title)}</h3>}
                {item.description && <p>{text(item.description)}</p>}
                {!pinned && item.media?.primary && <div className={styles.stepInlineMedia}><LandingMedia media={item.media.primary} /></div>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Benefits({ section }: { section: LandingSection }) {
  return (
    <section id="benefits" data-section-id="benefits" className={styles.section}>
      <Heading section={section} />
      <div className={styles.benefitGrid}>
        {section.items.map((item, index) => (
          <article key={item.id} className={`${styles.benefit} ${item.wide ? styles.benefitWide : ""}`} data-t2-reveal>
            {item.media?.primary && (
              <div className={styles.benefitMedia}>
                <div data-t2-parallax><LandingMedia media={item.media.primary} /></div>
              </div>
            )}
            <div className={styles.benefitCopy}>
              <span className={styles.index}>{pad(index)}</span>
              {item.icon && <span className={styles.icon}><LandingIcon name={item.icon} /></span>}
              {item.title && <h3>{text(item.title)}</h3>}
              {item.description && <p>{text(item.description)}</p>}
            </div>
          </article>
        ))}
      </div>
      <Actions actions={sectionActions(section)} />
    </section>
  );
}

function Testimonials({ section }: { section: LandingSection }) {
  return (
    <section id="testimonials" data-section-id="testimonials" className={`${styles.section} ${styles.testimonials}`}>
      <Heading section={section} />
      <div className={styles.quoteList}>
        {section.items.map((item) => {
          const image = typeof item.metadata?.dashboardImage === "string" ? item.metadata.dashboardImage : "";
          return (
            <figure key={item.id} className={`${styles.quote} ${image ? styles.quoteWithMedia : ""}`}>
              <div>
                {item.quote && <blockquote data-t2-words>{text(item.quote)}</blockquote>}
                <figcaption data-t2-eyebrow>
                  {item.name && <strong>{text(item.name)}</strong>}
                  {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).map(text).join(" · ")}</span>}
                </figcaption>
              </div>
              {image && <div className={styles.quoteMedia} data-t2-reveal><LandingMedia media={{ url: image, type: "image", alt: "" }} /></div>}
            </figure>
          );
        })}
      </div>
    </section>
  );
}

function SolutionVideo({ section }: { section: LandingSection }) {
  const media = section.media.primary;
  if (!media) return null;
  return (
    <section id="solutionVideo" data-section-id="solutionVideo" className={`${styles.section} ${styles.wide}`}>
      <Heading section={section} align="center" />
      <div className={`${styles.expand} ${styles.expandVideo}`} data-t2-expand>
        <div className={styles.expandMedia} data-t2-expand-media><LandingVideo media={media} /></div>
      </div>
    </section>
  );
}

function AboutUs({ section }: { section: LandingSection }) {
  const socialLinks = Array.isArray(section.metadata?.socialLinks)
    ? (section.metadata?.socialLinks as { label?: string; url?: string }[])
      .filter((link) => link.label && link.url)
      .map((link) => ({ label: link.label!, target: link.url!, kind: "href" as const, variant: "secondary" as const, blank: true }))
    : [];
  return (
    <section id="aboutUs" data-section-id="aboutUs" className={`${styles.section} ${styles.wide}`}>
      <div className={styles.statement}>
        {section.eyebrow && <span className={styles.eyebrow} data-t2-eyebrow>{text(section.eyebrow)}</span>}
        {section.title && <h2 data-t2-heading>{text(section.title)}</h2>}
        <span className={styles.rule} data-t2-rule aria-hidden />
        {section.description && <p className={styles.highlight} data-t2-highlight>{text(section.description)}</p>}
        <Actions actions={socialLinks.length ? socialLinks : sectionActions(section)} className={styles.linkRow} />
      </div>
      {section.media.primary && (
        <div className={styles.expand} data-t2-expand>
          <div className={styles.expandMedia} data-t2-expand-media><LandingMedia media={section.media.primary} /></div>
        </div>
      )}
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

function Cta({ section }: { section: LandingSection }) {
  return (
    <section id="cta" data-section-id="cta" className={styles.ctaWrap}>
      <div className={styles.cta} data-t2-grow>
        {section.eyebrow && <span className={styles.eyebrow} data-t2-eyebrow>{text(section.eyebrow)}</span>}
        {section.title && <h2 data-t2-heading>{text(section.title)}</h2>}
        {section.description && <p className={styles.lead}>{text(section.description)}</p>}
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </div>
    </section>
  );
}

/** Perguntas frequentes: lista com linhas finas e "+" que gira ao abrir. */
function Faq({ section }: { section: LandingSection }) {
  return (
    <section id="faq" data-section-id="faq" className={styles.section}>
      <Heading section={section} align="center" />
      <div className={styles.faqWrap} data-t2-reveal>
        <LandingFaq items={section.items} classes={{ list: styles.faqList, item: styles.faqItem, question: styles.faqQuestion, answer: styles.faqAnswer, answerInner: styles.faqAnswerInner, icon: styles.faqIcon }} icon={<Plus size={20} />} />
      </div>
      <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

/** Showcase: telas da plataforma em linhas alternadas. */
function Showcase({ section }: { section: LandingSection }) {
  return (
    <section id="showcase" data-section-id="showcase" className={styles.section}>
      <Heading section={section} align="center" />
      <LandingShowcaseRows items={section.items} classes={{ list: styles.showcaseList, row: styles.showcaseRow, media: styles.showcaseMedia, copy: styles.showcaseCopy, number: styles.showcaseNumber, label: styles.showcaseLabel }} reveal={{ "data-t2-reveal": "" }} />
    </section>
  );
}

/** Recursos avancados: grade com icones e numeros de destaque. */
function TechFeatures({ section }: { section: LandingSection }) {
  return (
    <section id="techFeatures" data-section-id="techFeatures" className={styles.section}>
      <Heading section={section} />
      <LandingFeatureGrid section={section} classes={{ grid: styles.featGrid, item: styles.featItem, icon: styles.featIcon, stats: styles.featStats, stat: styles.featStat, statValue: styles.featStatValue, statLabel: styles.featStatLabel }} reveal={{ "data-t2-reveal": "" }} />
    </section>
  );
}

/** Planos: cartao do plano com preco, recursos incluidos e chamada. */
function Pricing({ section }: { section: LandingSection }) {
  return (
    <section id="pricing" data-section-id="pricing" className={`${styles.section} ${styles.priceSection}`}>
      <Heading section={section} align="center" />
      <div className={styles.priceWrap}>
        <LandingPricingCard section={section} classes={{ card: styles.priceCard, badge: styles.priceBadge, name: styles.priceName, description: styles.priceDesc, priceRow: styles.priceRow, price: styles.priceValue, period: styles.pricePeriod, note: styles.priceNote, cta: `${styles.buttonPrimary} ${styles.priceCta}`, features: styles.priceFeatures, feature: styles.priceFeature, check: styles.priceCheck, footer: styles.priceFooter, footerLink: styles.priceFooterLink }} reveal={{ "data-t2-reveal": "" }} />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ tema

const SECTION_RENDERERS: Partial<Record<SectionId, (section: LandingSection, motionAllowed: boolean) => ReactElement | null>> = {
  socialProof: (section, motion) => <SocialProof section={section} motionAllowed={motion} />,
  products: (section, motion) => <Products section={section} motionAllowed={motion} />,
  howItWorks: (section, motion) => <HowItWorks section={section} motionAllowed={motion} />,
  benefits: (section) => <Benefits section={section} />,
  testimonials: (section) => <Testimonials section={section} />,
  solutionVideo: (section) => <SolutionVideo section={section} />,
  aboutUs: (section) => <AboutUs section={section} />,
  faq: (section) => <Faq section={section} />,
  showcase: (section) => <Showcase section={section} />,
  techFeatures: (section) => <TechFeatures section={section} />,
  pricing: (section) => <Pricing section={section} />,
  download: (section) => <Download section={section} />,
  cta: (section) => <Cta section={section} />,
};

export function Theme2({ content, configuration }: LandingThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { motionAllowed, motionIntensity } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);

  useTheme2Motion(rootRef, motionAllowed, motionIntensity);

  return (
    <Theme2Shell content={content} configuration={configuration} rootRef={rootRef}>
      {ordered.map((id) => {
        if (id === "hero") return <Hero key={id} section={content.hero} motionAllowed={motionAllowed} />;
        const render = SECTION_RENDERERS[id];
        return render ? <div key={id} className={styles.sectionShell}>{render(content[id], motionAllowed)}</div> : null;
      })}
    </Theme2Shell>
  );
}

/** Invólucro do tema (fundo, header, footer). `page` = páginas avulsas (/help, /contact...). */
export function Theme2Shell({ content, configuration, rootRef, page = false, children }: LandingShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { motionIntensity } = useLandingPerformance();
  const heroHasMedia = !page && Boolean(content.hero.media.primary);

  // Header transparente sobre o hero e solido depois de rolar (funcional, nao decorativo).
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const solidHeader = scrolled || menuOpen || !heroHasMedia;
  const closeMenu = () => setMenuOpen(false);

  return (
    <LandingMediaPolicyProvider policy={configuration.media}><div
      ref={rootRef}
      className={styles.root}
      data-landing-theme="theme2"
      data-landing-page={page ? "true" : undefined}
      style={{
        ...landingPresentationStyle(configuration),
        "--motion-scale": landingMotionScale[motionIntensity],
      } as CSSProperties}
    >
      <header className={`${styles.header} ${solidHeader ? styles.headerSolid : ""}`}>
        <a className={styles.brand} href="/" aria-label={branding.name}>
          <img src={branding.logo} alt="" />
          <span>{branding.name}</span>
        </a>
        <nav className={`${styles.nav} ${menuOpen ? styles.navOpen : ""}`} aria-label="Navegacao principal">
          {content.header.navLinks.map((action) => <LandingAction key={action.label} action={action} onNavigate={closeMenu} />)}
          <div className={styles.navActions}>
            {content.header.showChangeTheme && <ThemeToggle />}

            {Object.values(content.header.actions).filter(Boolean).map((action) => (
              <LandingAction
                key={action!.label}
                action={action!}
                onNavigate={closeMenu}
                className={action!.variant === "primary" ? styles.buttonPrimary : styles.buttonSecondary}
              />
            ))}
          </div>
        </nav>
        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main className={page ? styles.page : undefined}>{children}</main>

      <div className={styles.footerReveal} data-t2-footer>
        <footer className={styles.footer} data-t2-footer-inner>
          <div className={styles.footerBrand}>
            <img src={branding.logo} alt="" />
            <strong>{branding.name}</strong>
          </div>
          <div className={styles.footerColumns}>
            {content.footer.columns.map((column) => (
              <div key={column.title}>
                <h3>{column.title}</h3>
                {column.links.map((action) => <LandingAction key={action.label} action={action} />)}
              </div>
            ))}
          </div>
          <div className={styles.footerBottom}>
            <span>{text(content.footer.copyright)}</span>
            <div>{content.footer.links.map((action) => <LandingAction key={action.label} action={action} />)}</div>
          </div>
        </footer>
      </div>
    </div></LandingMediaPolicyProvider>
  );
}
