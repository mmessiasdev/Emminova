import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
import { LandingMedia, LandingMediaPolicyProvider } from "../../shared/LandingMedia";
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
import { CTA_FLOATS, Floats, floatsFromImages, HERO_FLOATS, Hill } from "./Theme4Art";
import type { LandingFloatingImage } from "../../../model/landingTypes";
import { useTheme4Motion } from "./useTheme4Motion";
import styles from "./theme4.module.css";

/*
 * theme4 - organico, vivo e cinetico (referencia visual: ethicallifeworld.com/about).
 * Paleta do branding.ts; tipografia grande em caixa alta; formas arredondadas; palcos de
 * rolagem com GSAP (useTheme4Motion). Sem movimento (mobile, reduced motion) cada secao vira
 * um layout estatico completo.
 */

const text = (value?: string) => (value ? interpolateLandingText(value) : "");
const sectionText = (value: string | undefined, section: LandingSection) =>
  (value ? interpolateLandingText(value, { totalSteps: section.items.length }) : "");
const pad = (index: number) => String(index + 1).padStart(2, "0");

/** Texto dividido em letras (para animar sem SplitText em textos decorativos). */
function Chars({ value }: { value: string }) {
  return <>{Array.from(value).map((char, index) => <span key={index} className={styles.char} data-t4-char>{char === " " ? " " : char}</span>)}</>;
}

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

function Eyebrow({ children }: { children: ReactNode }) {
  return <span className={styles.eyebrow}>{children}</span>;
}

function Heading({ section, align = "center", children }: { section: LandingSection; align?: "left" | "center"; children?: ReactNode }) {
  return (
    <div className={`${styles.heading} ${align === "left" ? styles.headingLeft : ""}`}>
      {section.eyebrow && <Eyebrow>{text(section.eyebrow)}</Eyebrow>}
      {section.title && <h2 data-t4-heading><LandingRichText text={sectionText(section.title, section)} /></h2>}
      {section.description && <p className={styles.lead} data-t4-reveal><LandingRichText text={sectionText(section.description, section)} /></p>}
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ hero

/**
 * Wallpaper do hero (`video_url` do hero.json, imagem ou video): fica atras do titulo com uma
 * camada na cor da marca por cima, para o texto continuar legivel. Video so toca com
 * movimento liberado; sem movimento mostra o poster (ou nada, se nao houver).
 */
function HeroWallpaper({ media, motionAllowed, overlayOpacity }: { media: LandingMediaData; motionAllowed: boolean; overlayOpacity?: number }) {
  return (
    <div className={styles.heroWallpaper} aria-hidden data-t4-hero-wallpaper>
      {media.type === "video"
        ? (motionAllowed
          ? <video src={media.url} poster={media.poster} muted playsInline loop autoPlay preload="metadata" />
          : media.poster ? <img src={media.poster} alt="" loading="eager" decoding="async" /> : null)
        : <img src={media.url} alt="" loading="eager" decoding="async" {...{ fetchpriority: "high" }} />}
      {/* `wallpaper_overlay_opacity` no hero.json controla a forca do degrade (padrao: 1). */}
      <span className={styles.heroWallpaperTint} style={overlayOpacity !== undefined ? { opacity: overlayOpacity } : undefined} />
    </div>
  );
}

function Hero({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const media = section.media.primary;
  // `floating_images` do hero.json substitui as estrelas; vazio, ficam as formas do tema.
  const floatingImages = (section.metadata?.floatingImages as LandingFloatingImage[] | undefined) ?? [];
  const heroFloats = floatsFromImages(floatingImages, HERO_FLOATS);
  return (
    <section
      id="hero"
      data-section-id="hero"
      className={`${styles.hero} ${motionAllowed ? styles.heroStage : ""}`}
      data-t4-hero-stage={motionAllowed || undefined}
    >
      <div className={styles.heroSticky}>
        {media && (
          <HeroWallpaper
            media={media}
            motionAllowed={motionAllowed}
            overlayOpacity={section.metadata?.wallpaperOverlayOpacity as number | undefined}
          />
        )}
        <span className={styles.heroGlow} data-t4-hero-glow aria-hidden />
        <Floats items={heroFloats} className={styles.heroFloats} />
        <div className={styles.heroTitleWrap}>
          <RotatingHeroTitle className={styles.heroTitle} data-t4-hero-title html={text(section.title)} words={section.metadata?.rotatingWords} animate={motionAllowed} />
        </div>
        <div className={styles.heroContent} data-t4-hero-content>
          <div className={styles.heroText}>
            {section.eyebrow && <span data-t4-hero-fade><Eyebrow>{text(section.eyebrow)}</Eyebrow></span>}
            {section.description && (
              <p className={styles.heroLead} data-t4-hero-fade><LandingRichText text={text(section.description)} /></p>
            )}
            <div data-t4-hero-fade><Actions actions={sectionActions(section)} /></div>
          </div>
          {section.sideImage ? (
            <div className={styles.heroSide} data-t4-hero-side>
              <HeroSideImage image={section.sideImage} />
            </div>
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
      {section.title && <p className={styles.logosTitle}>{text(section.title)}</p>}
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

/** Sobre: frase que acende (com capsulas de imagem no meio) + foto inclinada e titulo. */
function AboutUs({ section, gallery, motionAllowed }: { section: LandingSection; gallery: LandingMediaData[]; motionAllowed: boolean }) {
  const words = sectionText(section.description, section).split(/\s+/).filter(Boolean);
  const pillImages = gallery.filter((media) => media.type === "image").slice(0, 2);
  const pillAt = new Map<number, LandingMediaData>();
  pillImages.forEach((media, index) => pillAt.set(Math.floor((words.length * (index + 1)) / (pillImages.length + 1)), media));
  const socialLinks = Array.isArray(section.metadata?.socialLinks)
    ? (section.metadata?.socialLinks as { label?: string; url?: string }[])
      .filter((link) => link.label && link.url)
      .map((link) => ({ label: link.label!, target: link.url!, kind: "href" as const, variant: "secondary" as const, blank: true }))
    : [];
  const photo = section.media.primary;

  return (
    <section id="aboutUs" data-section-id="aboutUs" className={styles.about}>
      {words.length > 0 && (
        <div className={motionAllowed ? styles.statementStage : styles.statementStatic} data-t4-statement-stage={motionAllowed || undefined}>
          <div className={styles.statementSticky}>
            <span className={styles.statementGlow} data-t4-statement-glow aria-hidden />
            <p className={styles.statement} data-t4-statement>
              {words.map((word, index) => (
                <Fragment key={index}>
                  {pillAt.has(index) && (
                    <span className={styles.pill} data-t4-pill aria-hidden>
                      <img src={pillAt.get(index)!.url} alt="" loading="lazy" />
                    </span>
                  )}
                  <span data-t4-word>{word}</span>{" "}
                </Fragment>
              ))}
            </p>
          </div>
        </div>
      )}

      <div className={styles.tilt} data-t4-tilt>
        {photo && (
          <figure className={styles.tiltPhoto} data-t4-tilt-photo>
            <LandingMedia media={photo} />
          </figure>
        )}
        <div className={styles.tiltCopy} data-t4-tilt-copy>
          {section.eyebrow && <Eyebrow>{text(section.eyebrow)}</Eyebrow>}
          {section.title && <h2>{sectionText(section.title, section)}</h2>}
          <svg className={styles.signature} viewBox="0 0 220 60" aria-hidden focusable="false">
            <path d="M6 44C26 10 40 6 44 22S40 52 58 34 80 8 92 26 104 46 122 30 150 20 168 34 196 40 214 18" />
          </svg>
          <Actions actions={socialLinks.length ? socialLinks : sectionActions(section)} className={styles.chips} />
        </div>
      </div>
    </section>
  );
}

/** Polaroides nas margens (fora da coluna central de texto). */
const POLAROID_SPOTS = [
  { left: "3%", top: "12%", x: -120, y: 260, r: -14 },
  { left: "84%", top: "8%", x: 160, y: 320, r: 12 },
  { left: "2%", top: "62%", x: -90, y: 420, r: 9 },
  { left: "86%", top: "58%", x: 140, y: 380, r: -11 },
  { left: "44%", top: "84%", x: 0, y: 300, r: -6 },
];

/** Beneficios: titulos em linhas gigantes que giram em 3D sobre a foto + polaroides + cards. */
function Benefits({ section, backdrop }: { section: LandingSection; backdrop?: LandingMediaData }) {
  const withImages = section.items.filter((item) => item.media?.primary);
  return (
    <section id="benefits" data-section-id="benefits" className={styles.benefits}>
      <div className={styles.kinetic} data-t4-kinetic>
        {backdrop && backdrop.type === "image" && (
          <div className={styles.kineticBg} data-t4-kinetic-bg aria-hidden><img src={backdrop.url} alt="" loading="lazy" /></div>
        )}
        <span className={styles.kineticTint} aria-hidden />
        {withImages.slice(0, POLAROID_SPOTS.length).map((item, index) => {
          const spot = POLAROID_SPOTS[index];
          return (
            <figure
              key={item.id}
              className={styles.polaroid}
              style={{ left: spot.left, top: spot.top }}
              data-t4-move
              data-move-x={spot.x}
              data-move-y={spot.y}
              data-rotate={spot.r}
              aria-hidden
            >
              <img src={item.media!.primary!.url} alt="" loading="lazy" />
              <figcaption>{text(item.title)}</figcaption>
            </figure>
          );
        })}
        <div className={styles.kineticInner}>
          {section.eyebrow && <Eyebrow>{text(section.eyebrow)}</Eyebrow>}
          {section.title && <h2 className={styles.kineticTitle}>{sectionText(section.title, section)}</h2>}
          <ul className={styles.kineticLines} aria-hidden>
            {section.items.map((item) => <li key={item.id} data-t4-kinetic-line>{text(item.title)}</li>)}
          </ul>
        </div>
      </div>

      <div className={styles.benefitGrid}>
        {section.items.map((item, index) => (
          <article key={item.id} className={`${styles.benefitCard} ${item.wide ? styles.benefitWide : ""}`} data-t4-reveal>
            {item.media?.primary && <div className={styles.benefitImage}><LandingMedia media={item.media.primary} /></div>}
            <span className={styles.benefitIcon}>{item.icon ? <LandingIcon name={item.icon} /> : pad(index)}</span>
            {item.title && <h3>{text(item.title)}</h3>}
            {item.description && <p>{text(item.description)}</p>}
          </article>
        ))}
      </div>
      <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

/** Produtos: palco com colina, texto gigante e card de compra; os produtos trocam pela rolagem. */
function Products({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const items = section.items;
  const giant = text(section.eyebrow || section.title);
  if (!motionAllowed) {
    return (
      <section id="products" data-section-id="products" className={styles.section}>
        <Heading section={section} />
        <div className={styles.productList}>
          {items.map((item, index) => (
            <article key={item.id} className={styles.productCard} data-t4-reveal>
              {item.media?.primary && <div className={styles.productCardImage}><LandingMedia media={item.media.primary} /></div>}
              <div className={styles.productCardBody}>
                <span className={styles.productIndex}>{pad(index)}</span>
                {item.title && <h3>{text(item.title)}</h3>}
                {item.description && <p>{text(item.description)}</p>}
                {item.tags?.length ? <ul className={styles.tags}>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
                <Actions actions={item.actions ?? []} />
              </div>
            </article>
          ))}
        </div>
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </section>
    );
  }
  return (
    <section id="products" data-section-id="products" className={styles.productSection}>
      <div className={styles.productStage} data-t4-product-stage style={{ "--t4-count": items.length } as CSSProperties}>
        <div className={styles.productSticky}>
          <p className={styles.giant} data-t4-giant aria-hidden><Chars value={giant} /></p>
          <Hill />
          <div className={styles.productStack} data-t4-product-stack>
            {items.map((item) => item.media?.primary && (
              <div key={item.id} className={styles.productMedia} data-t4-product-media>
                <LandingMedia media={item.media.primary} />
              </div>
            ))}
          </div>
          <aside className={styles.buyCard} data-t4-buy>
            {section.eyebrow && <Eyebrow>{text(section.eyebrow)}</Eyebrow>}
            {section.title && <h2>{sectionText(section.title, section)}</h2>}
            {section.description && <p className={styles.buyLead}>{sectionText(section.description, section)}</p>}
            <div className={styles.buyItems}>
              {items.map((item, index) => (
                <article key={item.id} className={styles.buyItem} data-t4-product>
                  <span className={styles.productIndex}>{pad(index)} / {pad(items.length - 1)}</span>
                  {item.title && <h3>{text(item.title)}</h3>}
                  {item.description && <p>{text(item.description)}</p>}
                  {item.tags?.length ? <ul className={styles.tags}>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
                  <Actions actions={item.actions ?? []} />
                </article>
              ))}
            </div>
            <div className={styles.dots} aria-hidden>
              {items.map((item) => <span key={item.id} data-t4-product-dot />)}
            </div>
            <Actions actions={sectionActions(section)} />
          </aside>
        </div>
      </div>
    </section>
  );
}

function HowItWorks({ section }: { section: LandingSection }) {
  return (
    <section id="howItWorks" data-section-id="howItWorks" className={styles.section}>
      <Heading section={section} />
      <ol className={styles.steps}>
        {section.items.map((item, index) => (
          <li key={item.id} className={`${styles.step} ${index % 2 ? styles.stepFlip : ""}`}>
            {item.media?.primary && (
              <div className={styles.stepImage} data-t4-reveal>
                <div className={styles.stepImageInner} data-t4-parallax><LandingMedia media={item.media.primary} /></div>
              </div>
            )}
            <div className={styles.stepCopy} data-t4-reveal>
              <span className={styles.stepNumber} aria-hidden>{pad(index)}</span>
              {item.title && <h3>{text(item.title)}</h3>}
              {item.description && <p>{text(item.description)}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Testimonials({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const cards = section.items.map((item, index) => {
    const image = typeof item.metadata?.dashboardImage === "string" ? item.metadata.dashboardImage : "";
    return (
      <figure
        key={item.id}
        className={`${styles.quote} ${index % 3 === 1 ? styles.quoteTone : ""}`}
        data-t4-fan-card={motionAllowed || undefined}
        data-t4-reveal={motionAllowed ? undefined : true}
      >
        {image && <img className={styles.quoteImage} src={image} alt="" loading="lazy" />}
        {item.quote && <blockquote>{text(item.quote)}</blockquote>}
        <figcaption>
          {item.name && <strong>{text(item.name)}</strong>}
          {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).map(text).join(" · ")}</span>}
        </figcaption>
      </figure>
    );
  });
  return (
    <section id="testimonials" data-section-id="testimonials" className={styles.testimonials}>
      {motionAllowed ? (
        <div className={styles.fanStage} data-t4-fan-stage>
          <div className={styles.fanSticky}>
            <Heading section={section} />
            <div className={styles.fan}>{cards}</div>
          </div>
        </div>
      ) : (
        <div className={styles.section}>
          <Heading section={section} />
          <div className={styles.quoteGrid}>{cards}</div>
        </div>
      )}
    </section>
  );
}

function SolutionVideo({ section }: { section: LandingSection }) {
  const media = section.media.primary;
  if (!media) return null;
  return (
    <section id="solutionVideo" data-section-id="solutionVideo" className={styles.section}>
      <Heading section={section} />
      <div className={styles.video} data-t4-zoom><LandingVideo media={media} /></div>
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
      <Heading section={section} />
      <Actions actions={[...stores, ...sectionActions(section)]} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

function Cta({ section }: { section: LandingSection }) {
  return (
    <section id="cta" data-section-id="cta" className={styles.ctaWrap}>
      <div className={styles.cta}>
        <Floats items={CTA_FLOATS} />
        {section.eyebrow && <Eyebrow>{text(section.eyebrow)}</Eyebrow>}
        {section.title && <h2 data-t4-heading>{sectionText(section.title, section)}</h2>}
        {section.description && <p className={styles.lead}>{sectionText(section.description, section)}</p>}
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </div>
    </section>
  );
}

/** Perguntas frequentes: cartoes arredondados; o aberto ganha o tom suave da marca. */
function Faq({ section }: { section: LandingSection }) {
  return (
    <section id="faq" data-section-id="faq" className={styles.section}>
      <Heading section={section} />
      <div className={styles.faqWrap} data-t4-reveal>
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
      <Heading section={section} />
      <LandingShowcaseRows items={section.items} classes={{ list: styles.showcaseList, row: styles.showcaseRow, media: styles.showcaseMedia, copy: styles.showcaseCopy, number: styles.showcaseNumber, label: styles.showcaseLabel }} reveal={{ "data-t4-reveal": "" }} />
    </section>
  );
}

/** Recursos avancados: grade com icones e numeros de destaque. */
function TechFeatures({ section }: { section: LandingSection }) {
  return (
    <section id="techFeatures" data-section-id="techFeatures" className={styles.section}>
      <Heading section={section} align="left" />
      <LandingFeatureGrid section={section} classes={{ grid: styles.featGrid, item: styles.featItem, icon: styles.featIcon, stats: styles.featStats, stat: styles.featStat, statValue: styles.featStatValue, statLabel: styles.featStatLabel }} reveal={{ "data-t4-reveal": "" }} />
    </section>
  );
}

/** Planos: cartao do plano com preco, recursos incluidos e chamada. */
function Pricing({ section }: { section: LandingSection }) {
  return (
    <section id="pricing" data-section-id="pricing" className={styles.section}>
      <Heading section={section} />
      <div className={styles.priceWrap}>
        <LandingPricingCard section={section} classes={{ card: styles.priceCard, badge: styles.priceBadge, name: styles.priceName, description: styles.priceDesc, priceRow: styles.priceRow, price: styles.priceValue, period: styles.pricePeriod, note: styles.priceNote, cta: `${styles.buttonPrimary} ${styles.priceCta}`, features: styles.priceFeatures, feature: styles.priceFeature, check: styles.priceCheck, footer: styles.priceFooter, footerLink: styles.priceFooterLink }} reveal={{ "data-t4-reveal": "" }} />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ tema

export function Theme4({ content, configuration }: LandingThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { motionAllowed, motionIntensity } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);
  const gallery = content.hero.media.gallery ?? [];

  useTheme4Motion(rootRef, motionAllowed, motionIntensity);

  const render = (id: SectionId) => {
    const section = content[id];
    switch (id) {
      case "hero": return <Hero key={id} section={section} motionAllowed={motionAllowed} />;
      case "socialProof": return <SocialProof key={id} section={section} motionAllowed={motionAllowed} />;
      case "products": return <Products key={id} section={section} motionAllowed={motionAllowed} />;
      case "howItWorks": return <HowItWorks key={id} section={section} />;
      case "benefits": return <Benefits key={id} section={section} backdrop={content.hero.media.primary} />;
      case "testimonials": return <Testimonials key={id} section={section} motionAllowed={motionAllowed} />;
      case "solutionVideo": return <SolutionVideo key={id} section={section} />;
      case "aboutUs": return <AboutUs key={id} section={section} gallery={gallery} motionAllowed={motionAllowed} />;
      case "download": return <Download key={id} section={section} />;
      case "faq": return <Faq key={id} section={section} />;
      case "showcase": return <Showcase key={id} section={section} />;
      case "techFeatures": return <TechFeatures key={id} section={section} />;
      case "pricing": return <Pricing key={id} section={section} />;
      case "cta": return <Cta key={id} section={section} />;
      default: return null;
    }
  };

  return (
    <Theme4Shell content={content} configuration={configuration} rootRef={rootRef}>
      {ordered.map(render)}
    </Theme4Shell>
  );
}

/** Invólucro do tema (fundo, header, footer). `page` = páginas avulsas (/help, /contact...). */
export function Theme4Shell({ content, configuration, rootRef, page = false, children }: LandingShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { motionAllowed, motionIntensity } = useLandingPerformance();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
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
        data-landing-theme="theme4"
        data-landing-page={page ? "true" : undefined}
        data-t4-motion={motionAllowed && !page ? "on" : "off"}
        style={{
          ...landingPresentationStyle(configuration),
          "--motion-scale": landingMotionScale[motionIntensity],
        } as CSSProperties}
      >
        <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""} ${menuOpen ? styles.headerOpen : ""}`}>
          <a className={styles.logoTab} href="/" aria-label={branding.name}>
            <img src={branding.logo} alt="" />
            <span>{branding.name}</span>
          </a>
          <nav className={styles.navPill} aria-label="Navegacao principal">
            {content.header.navLinks.map((action) => <LandingAction key={action.label} action={action} onNavigate={closeMenu} />)}
          </nav>
          <div className={styles.navActions}>
            {content.header.showChangeTheme && <ThemeToggle />}
            {Object.values(content.header.actions).filter(Boolean).map((action) => (
              <LandingAction
                key={action!.label}
                action={action!}
                onNavigate={closeMenu}
                className={action!.variant === "primary" ? styles.buttonPrimary : styles.buttonGhost}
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
          {motionAllowed && !page && <span className={styles.progress} data-t4-progress aria-hidden />}
        </header>

        <main className={page ? styles.page : undefined}>{children}</main>

        <footer className={styles.footer}>
          <p className={styles.wordmark} data-t4-wordmark aria-hidden>
            <Chars value={branding.name} />
          </p>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand} data-t4-stagger>
              <img src={branding.logo} alt="" />
              <strong>{branding.name}</strong>
            </div>
            {content.footer.columns.map((column) => (
              <div key={column.title} className={styles.footerColumn}>
                <h3 data-t4-stagger>{column.title}</h3>
                {column.links.map((action) => (
                  <span key={`${action.label}-${action.target}`} data-t4-stagger><LandingAction action={action} /></span>
                ))}
              </div>
            ))}
          </div>
          <div className={styles.footerBottom}>
            <span data-t4-stagger>{text(content.footer.copyright)}</span>
            <div>
              {content.footer.links.map((action) => (
                <span key={action.label} data-t4-stagger><LandingAction action={action} /></span>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </LandingMediaPolicyProvider>
  );
}
