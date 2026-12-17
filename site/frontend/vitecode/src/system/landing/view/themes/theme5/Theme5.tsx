import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Menu, Plus, X } from "lucide-react";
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
import { useTheme5Motion } from "./useTheme5Motion";
import styles from "./theme5.module.css";

/*
 * theme5 - SaaS de produto, limpo e preciso (referencia visual: usemesh.com).
 * Grade quadriculada com brilho no cursor, palavra do titulo que se alterna, cena de cor
 * que vira a primaria do branding, abas fixas pela rolagem, "espalhado -> unificado",
 * lista fixa de produtos e frases que acendem. Sem movimento: tudo estatico e visivel.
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

function Heading({ section, align = "center" }: { section: LandingSection; align?: "left" | "center" }) {
  return (
    <div className={`${styles.heading} ${align === "left" ? styles.headingLeft : ""}`} data-t5-reveal>
      {section.eyebrow && <span className={styles.kicker}>{text(section.eyebrow)}</span>}
      {section.title && <h2><LandingRichText text={sectionText(section.title, section)} /></h2>}
      {section.description && <p className={styles.lead}><LandingRichText text={sectionText(section.description, section)} /></p>}
    </div>
  );
}

/** Texto que acende palavra a palavra com a rolagem. */
function FillText({ value, className }: { value: string; className?: string }) {
  const words = value.split(/\s+/).filter(Boolean);
  return (
    <p className={className} data-t5-fill>
      {words.map((word, index) => <span key={index} data-t5-word>{word} </span>)}
    </p>
  );
}

// ------------------------------------------------------------------ hero

/** Titulo com `rotating_words` (componente comum) no visual proprio do theme5. */
const HERO_TITLE_CLASSES = { slot: styles.blank, word: styles.blankWord, out: styles.blankOut, letter: styles.letter };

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
    <section id="hero" data-section-id="hero" className={styles.hero} data-t5-hero data-t5-glow-host>
      <span className={styles.grid} aria-hidden />
      <span className={styles.glow} aria-hidden />
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <div data-t5-hero-out>
            {section.eyebrow && <span className={styles.kicker}>{text(section.eyebrow)}</span>}
            <RotatingHeroTitle className={styles.heroTitle} html={text(section.title)} words={section.metadata?.rotatingWords} animate={motionAllowed} classes={HERO_TITLE_CLASSES} />
          </div>
          {section.description && <p className={styles.heroLead} data-t5-hero-out><LandingRichText text={text(section.description)} /></p>}
          <div data-t5-hero-out><Actions actions={sectionActions(section)} /></div>
        </div>
        {section.sideImage ? (
          <div className={styles.heroSide} data-t5-hero-out><HeroSideImage image={section.sideImage} /></div>
        ) : media ? (
          <div className={`${styles.heroSide} ${styles.window}`} data-t5-hero-out>
            <WindowBar />
            <HeroMedia media={media} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Barra de janela de app (tres pontos), para enquadrar capturas de tela. */
function WindowBar({ label }: { label?: string }) {
  return (
    <div className={styles.windowBar} aria-hidden>
      <span /><span /><span />
      {label && <b>{label}</b>}
    </div>
  );
}

// ------------------------------------------------------------------ secoes

/** Como funciona: abas fixas que avancam pela rolagem (ou clique). */
function HowItWorks({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const items = section.items;
  if (!motionAllowed) {
    return (
      <section id="howItWorks" data-section-id="howItWorks" className={`${styles.tabsStatic} ${styles.onPrimary}`}>
        <div className={styles.section}>
          <Heading section={section} align="left" />
          <ol className={styles.stepList}>
            {items.map((item, index) => (
              <li key={item.id} className={styles.stepCard}>
                <span className={styles.mono}>{pad(index)}</span>
                {item.title && <h3>{text(item.title)}</h3>}
                {item.description && <p>{text(item.description)}</p>}
                {item.media?.primary && (
                  <div className={styles.window}><WindowBar label={text(item.title)} /><LandingMedia media={item.media.primary} /></div>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }
  return (
    <section id="howItWorks" data-section-id="howItWorks" className={styles.onPrimary}>
      <div className={styles.tabsStage} data-t5-tabs-stage style={{ "--t5-count": items.length } as CSSProperties}>
        <div className={styles.tabsSticky} data-t5-glow-host>
          <span className={`${styles.grid} ${styles.gridOnPrimary}`} aria-hidden />
          <span className={styles.glow} aria-hidden />
          <div className={styles.tabsInner}>
            <div className={styles.tabsHead}>
              {section.title && <h2>{sectionText(section.title, section)}</h2>}
              {section.description && <p className={styles.lead}>{sectionText(section.description, section)}</p>}
            </div>
            <div className={styles.tabRow} role="tablist" aria-label={text(section.title) || "Passos"}>
              {items.map((item, index) => (
                <button key={item.id} type="button" role="tab" className={styles.tab} data-t5-tab aria-controls={`t5-panel-${item.id}`}>
                  <strong>{text(item.title)}</strong>
                  <span>{pad(index)} / {pad(items.length - 1)}</span>
                  <i className={styles.tabTrack} aria-hidden><i className={styles.tabBar} data-t5-tab-bar /></i>
                </button>
              ))}
            </div>
            <div className={styles.panels}>
              {items.map((item) => (
                <div key={item.id} id={`t5-panel-${item.id}`} role="tabpanel" className={styles.panel} data-t5-panel>
                  <div className={styles.panelCopy}>
                    {item.description && <p>{text(item.description)}</p>}
                  </div>
                  {item.media?.primary && (
                    <div className={`${styles.window} ${styles.panelWindow}`}>
                      <WindowBar label={text(item.title)} />
                      <div className={styles.panelMedia} data-t5-panel-media><LandingMedia media={item.media.primary} /></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Posicoes iniciais dos cards espalhados (px a partir do centro) e giro. */
const SCATTER = [
  { x: -430, y: -170, r: -8 },
  { x: 380, y: -190, r: 6 },
  { x: -470, y: 130, r: 5 },
  { x: 430, y: 150, r: -7 },
  { x: -60, y: 190, r: 3 },
  { x: 120, y: -270, r: -4 },
];

/** Beneficios: cards espalhados que se juntam num painel unico com cada item confirmado. */
function Benefits({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const items = section.items;
  const panel = (
    <div className={styles.unified} data-t5-unified>
      <div className={styles.unifiedHead}>
        <span className={styles.unifiedLogo}><img src={branding.logo} alt="" /></span>
        <strong>{text(section.title) || branding.name}</strong>
        <span className={styles.statusPill}>{branding.name}</span>
      </div>
      <ul className={styles.unifiedRows}>
        {items.map((item) => (
          <li key={item.id} className={styles.unifiedRow} data-t5-unified-row data-done={motionAllowed ? undefined : "true"}>
            <span className={styles.rowIcon}>{item.icon ? <LandingIcon name={item.icon} /> : <Check size={14} />}</span>
            <span className={styles.rowText}>
              <b>{text(item.title)}</b>
              {item.description && <small>{text(item.description)}</small>}
            </span>
            <span className={styles.rowCheck} aria-hidden><Check size={14} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
  if (!motionAllowed) {
    return (
      <section id="benefits" data-section-id="benefits" className={styles.section}>
        <Heading section={section} />
        <div className={styles.unifiedStatic}>{panel}</div>
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </section>
    );
  }
  return (
    <section id="benefits" data-section-id="benefits" className={styles.gatherSection}>
      <div className={styles.gatherStage} data-t5-gather-stage>
        <div className={styles.gatherSticky}>
          <div className={styles.gatherHead}>
            {section.title && <h2>{sectionText(section.title, section)}</h2>}
            {section.description && <p className={styles.lead}>{sectionText(section.description, section)}</p>}
          </div>
          <div className={styles.gatherField}>
            {items.slice(0, SCATTER.length).map((item, index) => {
              const spot = SCATTER[index];
              return (
                <article key={item.id} className={styles.scatterCard} data-t5-scatter data-x={spot.x} data-y={spot.y} data-r={spot.r} aria-hidden>
                  <span className={styles.scatterTag}>{pad(index)}</span>
                  {item.media?.primary
                    ? <img src={item.media.primary.url} alt="" loading="lazy" />
                    : item.icon && <span className={styles.rowIcon}><LandingIcon name={item.icon} /></span>}
                  <b>{text(item.title)}</b>
                </article>
              );
            })}
            {panel}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Produtos: lista fixa a esquerda (item ativo abre) e imagem a direita. */
function Products({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const items = section.items;
  const list = (item: LandingItem, index: number) => (
    <li key={item.id} className={styles.listItem} data-t5-list-item data-active={motionAllowed ? undefined : "true"}>
      <h3><span className={styles.mono}>{pad(index)}</span>{text(item.title)}</h3>
      {/* Um unico filho: o recolhimento por grid-template-rows (0fr -> 1fr) exige isso. */}
      <div className={styles.listBody}>
        <div>
          {item.description && <p>{text(item.description)}</p>}
          {item.tags?.length ? <ul className={styles.tags}>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
          <Actions actions={item.actions ?? []} />
        </div>
      </div>
      {!motionAllowed && item.media?.primary && (
        <div className={styles.window}><WindowBar label={text(item.title)} /><LandingMedia media={item.media.primary} /></div>
      )}
    </li>
  );
  if (!motionAllowed) {
    return (
      <section id="products" data-section-id="products" className={styles.section}>
        <Heading section={section} />
        <ol className={styles.listStatic}>{items.map(list)}</ol>
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </section>
    );
  }
  return (
    <section id="products" data-section-id="products" className={styles.listSection}>
      <div className={styles.listStage} data-t5-list-stage style={{ "--t5-count": items.length } as CSSProperties}>
        <div className={styles.listSticky}>
          <Heading section={section} />
          <div className={styles.listGrid}>
            <ol className={styles.list}>{items.map(list)}</ol>
            {/* Trilha vertical do progresso da rolagem (um ponto por item, clicavel). */}
            <div className={styles.rail} data-t5-rail>
              <span className={styles.railTrack} aria-hidden><span className={styles.railFill} data-t5-rail-fill /></span>
              {items.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.railDot}
                  data-t5-rail-dot
                  style={{ top: `${items.length > 1 ? (index / (items.length - 1)) * 100 : 0}%` }}
                  aria-label={`Ir para ${text(item.title) || `item ${index + 1}`}`}
                />
              ))}
            </div>
            <div className={`${styles.window} ${styles.listWindow}`}>
              <WindowBar label={text(section.eyebrow || section.title)} />
              <div className={styles.listMedias}>
                {items.map((item) => item.media?.primary && (
                  <div key={item.id} className={styles.listMedia} data-t5-list-media><LandingMedia media={item.media.primary} /></div>
                ))}
              </div>
            </div>
          </div>
          <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
        </div>
      </div>
    </section>
  );
}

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

/** Depoimentos: um em destaque (palavras acendem) + os demais em cards. */
function Testimonials({ section }: { section: LandingSection }) {
  const [main, ...rest] = [...section.items].sort((a, b) => Number(Boolean(b.metadata?.dashboardImage)) - Number(Boolean(a.metadata?.dashboardImage)));
  if (!main) return null;
  const image = typeof main.metadata?.dashboardImage === "string" ? main.metadata.dashboardImage : "";
  return (
    <section id="testimonials" data-section-id="testimonials" className={styles.testimonials}>
      <div className={styles.section}>
        <Heading section={section} align="left" />
        <figure className={styles.featureQuote}>
          <div>
            <span className={styles.quoteMark} aria-hidden>“</span>
            {main.quote && <FillText value={text(main.quote)} className={styles.featureQuoteText} />}
            <figcaption>
              <strong>— {text(main.name)}</strong>
              {(main.role || main.company) && <span>{[main.role, main.company].filter(Boolean).map(text).join(" · ")}</span>}
            </figcaption>
          </div>
          {image && <img className={styles.quotePhoto} src={image} alt="" loading="lazy" />}
        </figure>
        {rest.length > 0 && (
          <div className={styles.quoteRow}>
            {rest.map((item) => (
              <figure key={item.id} className={styles.quoteCard} data-t5-reveal>
                {item.quote && <blockquote>{text(item.quote)}</blockquote>}
                <figcaption>
                  <strong>{text(item.name)}</strong>
                  {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).map(text).join(" · ")}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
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
    <section id="aboutUs" data-section-id="aboutUs" className={styles.section}>
      <div className={styles.about}>
        <div>
          {section.eyebrow && <span className={styles.kicker}>{text(section.eyebrow)}</span>}
          {section.title && <h2 className={styles.aboutTitle}>{sectionText(section.title, section)}</h2>}
          {section.description && <FillText value={sectionText(section.description, section)} className={styles.aboutText} />}
          <Actions actions={socialLinks.length ? socialLinks : sectionActions(section)} className={styles.chips} />
        </div>
        {section.media.primary && (
          <div className={`${styles.window} ${styles.aboutWindow}`} data-t5-reveal>
            <WindowBar />
            <LandingMedia media={section.media.primary} />
          </div>
        )}
      </div>
    </section>
  );
}

function SolutionVideo({ section }: { section: LandingSection }) {
  const media = section.media.primary;
  if (!media) return null;
  return (
    <section id="solutionVideo" data-section-id="solutionVideo" className={styles.section}>
      <Heading section={section} />
      <div className={`${styles.window} ${styles.video}`} data-t5-reveal>
        <WindowBar label={text(media.alt)} />
        <div className={styles.videoFrame}><LandingVideo media={media} /></div>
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
      <Heading section={section} />
      <Actions actions={[...stores, ...sectionActions(section)]} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

function Cta({ section }: { section: LandingSection }) {
  return (
    <section id="cta" data-section-id="cta" className={styles.ctaWrap}>
      <div className={styles.cta} data-t5-glow-host data-t5-reveal>
        <span className={styles.ctaGlow} aria-hidden />
        {section.eyebrow && <span className={styles.kicker}>{text(section.eyebrow)}</span>}
        {section.title && <h2>{sectionText(section.title, section)}</h2>}
        {section.description && <p className={styles.lead}>{sectionText(section.description, section)}</p>}
        <Actions actions={sectionActions(section)} className={`${styles.actions} ${styles.actionsCenter}`} />
      </div>
    </section>
  );
}

/** Perguntas frequentes: cartoes de produto (borda fina, sombra leve) com "+" na cor primaria. */
function Faq({ section }: { section: LandingSection }) {
  return (
    <section id="faq" data-section-id="faq" className={styles.section}>
      <Heading section={section} />
      <div className={styles.faqWrap} data-t5-reveal>
        <LandingFaq items={section.items} classes={{ list: styles.faqList, item: styles.faqItem, question: styles.faqQuestion, answer: styles.faqAnswer, answerInner: styles.faqAnswerInner, icon: styles.faqIcon }} icon={<Plus size={18} />} />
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
      <LandingShowcaseRows items={section.items} classes={{ list: styles.showcaseList, row: styles.showcaseRow, media: styles.showcaseMedia, copy: styles.showcaseCopy, number: styles.showcaseNumber, label: styles.showcaseLabel }} reveal={{ "data-t5-reveal": "" }} />
    </section>
  );
}

/** Recursos avancados: grade com icones e numeros de destaque. */
function TechFeatures({ section }: { section: LandingSection }) {
  return (
    <section id="techFeatures" data-section-id="techFeatures" className={styles.section}>
      <Heading section={section} align="left" />
      <LandingFeatureGrid section={section} classes={{ grid: styles.featGrid, item: styles.featItem, icon: styles.featIcon, stats: styles.featStats, stat: styles.featStat, statValue: styles.featStatValue, statLabel: styles.featStatLabel }} reveal={{ "data-t5-reveal": "" }} />
    </section>
  );
}

/** Planos: cartao do plano com preco, recursos incluidos e chamada. */
function Pricing({ section }: { section: LandingSection }) {
  return (
    <section id="pricing" data-section-id="pricing" className={styles.section}>
      <Heading section={section} />
      <div className={styles.priceWrap}>
        <LandingPricingCard section={section} classes={{ card: styles.priceCard, badge: styles.priceBadge, name: styles.priceName, description: styles.priceDesc, priceRow: styles.priceRow, price: styles.priceValue, period: styles.pricePeriod, note: styles.priceNote, cta: `${styles.buttonPrimary} ${styles.priceCta}`, features: styles.priceFeatures, feature: styles.priceFeature, check: styles.priceCheck, footer: styles.priceFooter, footerLink: styles.priceFooterLink }} reveal={{ "data-t5-reveal": "" }} />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ tema

export function Theme5({ content, configuration }: LandingThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { motionAllowed, motionIntensity } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);

  useTheme5Motion(rootRef, motionAllowed, motionIntensity);

  const render = (id: SectionId) => {
    const section = content[id];
    switch (id) {
      case "hero": return <Hero key={id} section={section} motionAllowed={motionAllowed} />;
      case "howItWorks": return <HowItWorks key={id} section={section} motionAllowed={motionAllowed} />;
      case "benefits": return <Benefits key={id} section={section} motionAllowed={motionAllowed} />;
      case "products": return <Products key={id} section={section} motionAllowed={motionAllowed} />;
      case "socialProof": return <SocialProof key={id} section={section} motionAllowed={motionAllowed} />;
      case "testimonials": return <Testimonials key={id} section={section} />;
      case "aboutUs": return <AboutUs key={id} section={section} />;
      case "solutionVideo": return <SolutionVideo key={id} section={section} />;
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
    <Theme5Shell content={content} configuration={configuration} rootRef={rootRef}>
      {ordered.map(render)}
    </Theme5Shell>
  );
}

/** Invólucro do tema (fundo, header, footer). `page` = páginas avulsas (/help, /contact...). */
export function Theme5Shell({ content, configuration, rootRef, page = false, children }: LandingShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { motionAllowed, motionIntensity } = useLandingPerformance();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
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
        data-landing-theme="theme5"
        data-landing-page={page ? "true" : undefined}
        data-t5-motion={motionAllowed && !page ? "on" : "off"}
        style={{
          ...landingPresentationStyle(configuration),
          "--motion-scale": landingMotionScale[motionIntensity],
        } as CSSProperties}
      >
        {motionAllowed && !page && <span className={styles.scene} data-t5-scene aria-hidden />}

        <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""} ${menuOpen ? styles.headerOpen : ""}`}>
          <div className={styles.headerInner}>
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
          </div>
        </header>

        <main className={page ? `${styles.main} ${styles.page}` : styles.main}>{children}</main>

        <footer className={styles.footer}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <a className={styles.brand} href="/" aria-label={branding.name}>
                <img src={branding.logo} alt="" />
                <span>{branding.name}</span>
              </a>
            </div>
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
