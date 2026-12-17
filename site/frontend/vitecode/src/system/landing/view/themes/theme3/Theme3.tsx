import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import { ArrowUp, Menu, Plus, X } from "lucide-react";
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
import { NetworkBackdrop, NetworkDiagram } from "./Theme3Art";
import { HeroSchematic } from "./Theme3Schematic";
import { useFiberBundle } from "./useFiberBundle";
import { useTheme3Motion } from "./useTheme3Motion";
import styles from "./theme3.module.css";

/*
 * theme3 - prancha tecnica noturna (referencia visual: fttxmaps.com).
 * Fibras opticas na margem ligam o topo a cada rotulo de secao; mapa de rede ao fundo;
 * titulos condensados em caixa alta, rotulos e legendas em fonte mono.
 */

const text = (value?: string) => (value ? interpolateLandingText(value) : "");
const pad = (index: number) => String(index + 1).padStart(2, "0");
/** Texto de secao com variaveis como {totalSteps} (quantidade de itens). */
const sectionText = (value: string | undefined, section: LandingSection) =>
  (value ? interpolateLandingText(value, { totalSteps: section.items.length }) : "");

/** Destaca `highlight` dentro do titulo (cor de destaque). Em depoimentos `highlight` e um objeto: ignora. */
function Highlighted({ title, highlight }: { title: string; highlight?: unknown }) {
  const mark = typeof highlight === "string" ? text(highlight).trim() : "";
  const index = mark ? title.toLowerCase().indexOf(mark.toLowerCase()) : -1;
  if (index < 0) return <LandingRichText text={title} />;
  return <>{title.slice(0, index)}<em>{title.slice(index, index + mark.length)}</em>{title.slice(index + mark.length)}</>;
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

/** "-- 02 · ROTULO": numero da secao + eyebrow. Ponto de chegada de uma fibra. */
function SectionLabel({ number, label, tone }: { number: number; label?: string; tone: number }) {
  return (
    <p className={styles.label} data-t3-fiber style={{ "--t3-tone": `var(--t3-fiber-${tone % 6})` } as CSSProperties}>
      <span className={styles.labelLine} aria-hidden />
      <b>{pad(number)}</b>
      {label && <><span aria-hidden>·</span>{text(label)}</>}
    </p>
  );
}

function Heading({ section, number, align = "left" }: { section: LandingSection; number: number; align?: "left" | "center" }) {
  return (
    <div className={`${styles.heading} ${align === "center" ? styles.headingCenter : ""}`} data-t3-reveal>
      <SectionLabel number={number} label={section.eyebrow} tone={number} />
      {section.title && <h2><Highlighted title={sectionText(section.title, section)} highlight={section.highlight} /></h2>}
      {section.description && <p className={styles.lead}><LandingRichText text={sectionText(section.description, section)} /></p>}
    </div>
  );
}

/** Figura com moldura e legenda "FIG. 0X — ...". */
function Figure({ media, number, caption, className = "" }: { media: LandingMediaData; number: number; caption?: string; className?: string }) {
  const legend = text(caption || media.alt);
  return (
    <figure className={`${styles.figure} ${className}`}>
      <div className={styles.figureFrame}>
        {media.type === "video" || /youtu|vimeo/i.test(media.url) ? <LandingVideo media={media} /> : <LandingMedia media={media} />}
      </div>
      <figcaption>FIG. {pad(number - 1)}{legend ? ` — ${legend}` : ""}</figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------ hero

function HeroMedia({ media, motionAllowed }: { media: LandingMediaData; motionAllowed: boolean }) {
  const presentation = useLandingMediaAttributes();
  if (media.type === "video") {
    if (!motionAllowed && media.poster) return <img {...presentation} src={media.poster} alt={media.alt} />;
    return (
      <video
        {...presentation}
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
  return <img {...presentation} src={media.url} alt={media.alt} loading="eager" decoding="async" />;
}

function Hero({ section, motionAllowed }: { section: LandingSection; motionAllowed: boolean }) {
  const media = section.media.primary;
  const centered = String(section.metadata?.textAlign ?? "").toLowerCase() === "center";
  return (
    <section
      id="hero"
      data-section-id="hero"
      className={`${styles.hero} ${centered ? styles.heroCenter : ""} ${section.sideImage ? styles.heroHasSide : ""}`}
    >
      <div className={styles.heroGrid}>
        <div className={styles.heroCopy}>
          {section.eyebrow && <span className={styles.badge} data-t3-fiber>{text(section.eyebrow)}</span>}
          <RotatingHeroTitle html={text(section.title)} words={section.metadata?.rotatingWords} animate={motionAllowed} />
          {section.description && <p className={styles.heroLead}><LandingRichText text={text(section.description)} /></p>}
          <Actions actions={sectionActions(section)} />
        </div>
        {/* Imagem lateral com passos (side_image) tem prioridade sobre a midia do hero. */}
        {section.sideImage ? (
          <div className={`${styles.figure} ${styles.heroFigure} ${styles.heroSide}`}>
            <HeroSideImage image={section.sideImage} captionPrefix="FIG. 01 — " />
          </div>
        ) : media && (
          <figure className={`${styles.figure} ${styles.heroFigure}`}>
            <div className={styles.figureFrame}><HeroMedia media={media} motionAllowed={motionAllowed} /></div>
            {media.alt && <figcaption>FIG. 01 — {text(media.alt)}</figcaption>}
          </figure>
        )}
      </div>
      <HeroSchematic labels={["01", "02", "03", "04"]} />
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
            {section.items.map((item) => <LogoItem key={`${item.id}-main`} item={item} hidden={false} />)}
            {section.items.map((item) => <LogoItem key={`${item.id}-copy`} item={item} hidden />)}
          </ul>
        </div>
      ) : (
        <ul className={styles.logoGrid}>{section.items.map((item) => <LogoItem key={item.id} item={item} hidden={false} />)}</ul>
      )}
    </section>
  );
}

/** Produtos em abas: lista a esquerda, figura e detalhes a direita (teclado: setas, Home, End). */
function Products({ section, number, motionAllowed }: { section: LandingSection; number: number; motionAllowed: boolean }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const layoutRef = useRef<HTMLDivElement>(null);
  const items = section.items;
  useEffect(() => {
    if (!layoutRef.current || !motionAllowed || section.metadata?.fixed !== true || items.length < 2) return;
    const media = window.matchMedia("(min-width: 1024px) and (min-height: 600px)");
    const update = () => {
      if (!media.matches) return;
      const boxes = tabs.current.map((tab) => tab?.getBoundingClientRect());
      if (!boxes[0] || !boxes[boxes.length - 1] || boxes[0].top > window.innerHeight || boxes[boxes.length - 1]!.bottom < 0) return;
      const center = window.innerHeight / 2;
      let closest = 0;
      let distance = Infinity;
      boxes.forEach((box, index) => {
        if (!box) return;
        const next = Math.abs((box.top + box.bottom) / 2 - center);
        if (next < distance) { distance = next; closest = index; }
      });
      setActive(closest);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [motionAllowed, section.metadata?.fixed, items.length]);
  const current = items[Math.min(active, items.length - 1)];
  const select = (index: number, focus = false) => {
    setActive(index);
    if (focus) tabs.current[index]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key as "ArrowDown"];
    if (step) {
      event.preventDefault();
      select((active + step + items.length) % items.length, true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      select(event.key === "Home" ? 0 : items.length - 1, true);
    }
  };
  if (!current) return null;
  return (
    <section id="products" data-section-id="products" className={styles.section}>
      <div ref={layoutRef} className={styles.tabsLayout} data-fixed={section.metadata?.fixed === true && motionAllowed ? "true" : undefined}>
        <div>
          <Heading section={section} number={number} />
          <div className={styles.tabList} role="tablist" aria-label={text(section.title) || "Produtos"} onKeyDown={onKeyDown} data-t3-reveal>
            {items.map((item, index) => (
              <button
                key={item.id}
                ref={(node) => { tabs.current[index] = node; }}
                type="button"
                role="tab"
                id={`t3-tab-${item.id}`}
                aria-selected={index === active}
                aria-controls={`t3-panel-${item.id}`}
                tabIndex={index === active ? 0 : -1}
                className={styles.tab}
                onClick={() => select(index)}
              >
                {text(item.title)}
              </button>
            ))}
          </div>
        </div>
        <div
          className={styles.tabPanel}
          role="tabpanel"
          id={`t3-panel-${current.id}`}
          aria-labelledby={`t3-tab-${current.id}`}
          data-t3-reveal
        >
          {current.media?.primary && <Figure key={current.id} media={current.media.primary} number={number + active + 1} caption={current.title} />}
          {current.description && <p className={styles.panelText}>{text(current.description)}</p>}
          {current.tags?.length ? <ul className={styles.tags}>{current.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}
          <Actions actions={current.actions ?? []} />
        </div>
      </div>
      <Actions actions={sectionActions(section)} />
    </section>
  );
}

/** Passos em linhas alternadas: figura e texto. */
function HowItWorks({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="howItWorks" data-section-id="howItWorks" className={styles.section}>
      <Heading section={section} number={number} />
      <ol className={styles.rows}>
        {section.items.map((item, index) => (
          <li key={item.id} className={`${styles.row} ${index % 2 ? styles.rowFlip : ""}`} data-t3-reveal>
            {item.media?.primary && <Figure media={item.media.primary} number={number + index + 1} caption={item.title} />}
            <div className={styles.rowCopy}>
              <span className={styles.mono}>{pad(index)}{section.eyebrow ? ` · ${text(section.eyebrow)}` : ""}</span>
              {item.title && <h3>{text(item.title)}</h3>}
              {item.description && <p>{text(item.description)}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Memorial: painel com borda de destaque e colunas "0X · TITULO". */
function Benefits({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="benefits" data-section-id="benefits" className={styles.section}>
      <div className={styles.memorial} data-t3-reveal>
        <SectionLabel number={number} label={section.eyebrow} tone={number} />
        {section.title && <h2><Highlighted title={text(section.title)} highlight={section.highlight} /></h2>}
        {section.description && <p className={styles.memorialLead}>{text(section.description)}</p>}
        <hr className={styles.dashed} />
        <div className={styles.memorialGrid}>
          {section.items.map((item, index) => (
            <article key={item.id} className={styles.memorialItem}>
              <h3>
                <span className={styles.mono}>{pad(index)} ·</span>
                {item.icon && <span className={styles.icon}><LandingIcon name={item.icon} /></span>}
                {text(item.title)}
              </h3>
              {item.description && <p>{text(item.description)}</p>}
            </article>
          ))}
        </div>
      </div>
      <Actions actions={sectionActions(section)} />
    </section>
  );
}

function Testimonials({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="testimonials" data-section-id="testimonials" className={styles.section}>
      <Heading section={section} number={number} />
      <div className={styles.quotes}>
        {section.items.map((item) => (
          <figure key={item.id} className={styles.quote} data-t3-reveal>
            {item.quote && <blockquote>{text(item.quote)}</blockquote>}
            <figcaption>
              {item.name && <strong>{text(item.name)}</strong>}
              {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).map(text).join(" · ")}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function SolutionVideo({ section, number }: { section: LandingSection; number: number }) {
  const media = section.media.primary;
  if (!media) return null;
  return (
    <section id="solutionVideo" data-section-id="solutionVideo" className={styles.section}>
      <Heading section={section} number={number} align="center" />
      <div className={styles.videoWrap} data-t3-reveal>
        <Figure media={media} number={number + 1} caption={media.alt} className={styles.videoFigure} />
      </div>
    </section>
  );
}

function AboutUs({ section, number }: { section: LandingSection; number: number }) {
  const socialLinks = Array.isArray(section.metadata?.socialLinks)
    ? (section.metadata?.socialLinks as { label?: string; url?: string }[])
      .filter((link) => link.label && link.url)
      .map((link) => ({ label: link.label!, target: link.url!, kind: "href" as const, variant: "secondary" as const, blank: true }))
    : [];
  return (
    <section id="aboutUs" data-section-id="aboutUs" className={styles.section}>
      <div className={styles.split}>
        <div data-t3-reveal>
          <SectionLabel number={number} label={section.eyebrow} tone={number} />
          {section.title && (
            <h2 className={styles.underlined}>
              <Highlighted title={text(section.title)} highlight={section.highlight} />
              <svg className={styles.scribble} viewBox="0 0 260 12" preserveAspectRatio="none" aria-hidden focusable="false">
                <path d="M2 8C40 3 70 10 110 6S190 2 258 7" pathLength={100} />
              </svg>
            </h2>
          )}
          {section.description && <p className={styles.lead}>{text(section.description)}</p>}
          <Actions actions={socialLinks.length ? socialLinks : sectionActions(section)} className={styles.chips} />
        </div>
        {section.media.primary && (
          <div data-t3-reveal><Figure media={section.media.primary} number={number + 1} caption={section.media.primary.alt} /></div>
        )}
      </div>
    </section>
  );
}

function Download({ section, number }: { section: LandingSection; number: number }) {
  const stores = [
    branding.appStoreUrl?.trim() && { label: "App Store", target: branding.appStoreUrl.trim(), kind: "href" as const, variant: "primary" as const, blank: true },
    branding.playStoreUrl?.trim() && { label: "Google Play", target: branding.playStoreUrl.trim(), kind: "href" as const, variant: "secondary" as const, blank: true },
  ].filter(Boolean) as LandingActionData[];
  return (
    <section id="download" data-section-id="download" className={styles.section}>
      <Heading section={section} number={number} align="center" />
      <Actions actions={[...stores, ...sectionActions(section)]} className={`${styles.actions} ${styles.actionsCenter}`} />
    </section>
  );
}

function Cta({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="cta" data-section-id="cta" className={styles.section}>
      <div className={styles.closing}>
        <div data-t3-reveal>
          <SectionLabel number={number} label={section.eyebrow} tone={number} />
          {section.title && <h2 className={styles.closingTitle}><Highlighted title={text(section.title)} highlight={section.highlight} /></h2>}
          {section.description && <p className={styles.lead}>{text(section.description)}</p>}
          <Actions actions={sectionActions(section)} />
        </div>
        <div className={styles.diagramFrame} data-t3-reveal><NetworkDiagram /></div>
      </div>
    </section>
  );
}

/** Perguntas frequentes: titulo fixo a esquerda e perguntas numeradas a direita. */
function Faq({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="faq" data-section-id="faq" className={styles.section}>
      <div className={styles.faqGrid}>
        <div className={styles.faqAside}>
          <Heading section={section} number={number} />
          <Actions actions={sectionActions(section)} />
        </div>
        <div data-t3-reveal>
          <LandingFaq items={section.items} classes={{ list: styles.faqList, item: styles.faqItem, question: styles.faqQuestion, answer: styles.faqAnswer, answerInner: styles.faqAnswerInner, icon: styles.faqIcon }} icon={<Plus size={18} />} numbered numberClassName={styles.faqNumber} />
        </div>
      </div>
    </section>
  );
}

/** Showcase: telas da plataforma em linhas alternadas. */
function Showcase({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="showcase" data-section-id="showcase" className={styles.section}>
      <Heading section={section} number={number} align="center" />
      <LandingShowcaseRows items={section.items} classes={{ list: styles.showcaseList, row: styles.showcaseRow, media: styles.showcaseMedia, copy: styles.showcaseCopy, number: styles.showcaseNumber, label: styles.showcaseLabel }} reveal={{ "data-t3-reveal": "" }} />
    </section>
  );
}

/** Recursos avancados: grade com icones e numeros de destaque. */
function TechFeatures({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="techFeatures" data-section-id="techFeatures" className={styles.section}>
      <Heading section={section} number={number} />
      <LandingFeatureGrid section={section} classes={{ grid: styles.featGrid, item: styles.featItem, icon: styles.featIcon, stats: styles.featStats, stat: styles.featStat, statValue: styles.featStatValue, statLabel: styles.featStatLabel }} reveal={{ "data-t3-reveal": "" }} />
    </section>
  );
}

/** Planos: cartao do plano com preco, recursos incluidos e chamada. */
function Pricing({ section, number }: { section: LandingSection; number: number }) {
  return (
    <section id="pricing" data-section-id="pricing" className={styles.section}>
      <Heading section={section} number={number} align="center" />
      <div className={styles.priceWrap}>
        <LandingPricingCard section={section} classes={{ card: styles.priceCard, badge: styles.priceBadge, name: styles.priceName, description: styles.priceDesc, priceRow: styles.priceRow, price: styles.priceValue, period: styles.pricePeriod, note: styles.priceNote, cta: `${styles.buttonPrimary} ${styles.priceCta}`, features: styles.priceFeatures, feature: styles.priceFeature, check: styles.priceCheck, footer: styles.priceFooter, footerLink: styles.priceFooterLink }} reveal={{ "data-t3-reveal": "" }} />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ tema

type Renderer = (section: LandingSection, number: number, motionAllowed: boolean) => ReactElement | null;

const SECTION_RENDERERS: Partial<Record<SectionId, Renderer>> = {
  socialProof: (section, _number, motion) => <SocialProof section={section} motionAllowed={motion} />,
  products: (section, number, motion) => <Products section={section} number={number} motionAllowed={motion} />,
  howItWorks: (section, number) => <HowItWorks section={section} number={number} />,
  benefits: (section, number) => <Benefits section={section} number={number} />,
  testimonials: (section, number) => <Testimonials section={section} number={number} />,
  solutionVideo: (section, number) => <SolutionVideo section={section} number={number} />,
  aboutUs: (section, number) => <AboutUs section={section} number={number} />,
  faq: (section, number) => <Faq section={section} number={number} />,
  showcase: (section, number) => <Showcase section={section} number={number} />,
  techFeatures: (section, number) => <TechFeatures section={section} number={number} />,
  pricing: (section, number) => <Pricing section={section} number={number} />,
  download: (section, number) => <Download section={section} number={number} />,
  cta: (section, number) => <Cta section={section} number={number} />,
};

/** Secoes sem rotulo numerado (nao contam na numeracao). */
const UNNUMBERED = new Set<SectionId>(["hero", "socialProof"]);

export function Theme3({ content, configuration }: LandingThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fibersRef = useRef<SVGSVGElement>(null);
  const { motionAllowed } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);

  useFiberBundle(rootRef, fibersRef, motionAllowed);
  useTheme3Motion(rootRef, motionAllowed);

  let counter = 1;
  const numbers = new Map<SectionId, number>();
  ordered.forEach((id) => { if (!UNNUMBERED.has(id)) numbers.set(id, ++counter); });

  return (
    <Theme3Shell content={content} configuration={configuration} rootRef={rootRef} fibersRef={fibersRef}>
      {ordered.map((id) => {
        if (id === "hero") return <Hero key={id} section={content.hero} motionAllowed={motionAllowed} />;
        const render = SECTION_RENDERERS[id];
        return render ? <div key={id} className={styles.band}>{render(content[id], numbers.get(id) ?? 1, motionAllowed)}</div> : null;
      })}
    </Theme3Shell>
  );
}

/** Invólucro do tema (fundo, header, footer). `page` = páginas avulsas (/help, /contact...). */
export function Theme3Shell({
  content,
  configuration,
  rootRef,
  fibersRef,
  page = false,
  children,
}: LandingShellProps & { fibersRef?: RefObject<SVGSVGElement | null> }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const { motionAllowed, motionIntensity, scrollBehavior } = useLandingPerformance();

  // Barra compacta depois do topo (funcional, nao decorativa).
  useEffect(() => {
    const update = () => setCompact(window.scrollY > 72);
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
        data-landing-theme="theme3"
        data-landing-page={page ? "true" : undefined}
        data-t3-motion={motionAllowed && !page ? "on" : "off"}
        style={{
          ...landingPresentationStyle(configuration),
          "--motion-scale": landingMotionScale[motionIntensity],
        } as CSSProperties}
      >
        <NetworkBackdrop />
        <span className={styles.frame} aria-hidden />
        {fibersRef && <svg ref={fibersRef} className={styles.fibers} aria-hidden focusable="false" />}

        <header className={`${styles.header} ${compact || menuOpen ? styles.headerCompact : ""}`} data-t3-header>
          <div className={styles.headerInner}>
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
          </div>
          {motionAllowed && !page && <span className={styles.progress} data-t3-progress aria-hidden />}
        </header>

        <main className={page ? `${styles.main} ${styles.page}` : styles.main}>{children}</main>

        <footer className={styles.footer}>
          <div className={styles.footerRow}>
            <a className={styles.footerBrand} href="/" aria-label={branding.name}>
              <img src={branding.logo} alt="" />
              <strong>{branding.name}</strong>
            </a>
            <nav aria-label="Rodape">
              {content.footer.columns.flatMap((column) => column.links).map((action) => (
                <LandingAction key={`${action.label}-${action.target}`} action={action} />
              ))}
              {content.footer.links.map((action) => <LandingAction key={`bottom-${action.label}`} action={action} />)}
            </nav>
            <span className={styles.copyright}>{text(content.footer.copyright)}</span>
          </div>
          <button type="button" className={styles.toTop} onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior })}>
            <ArrowUp size={14} aria-hidden /> Voltar ao topo
          </button>
        </footer>
      </div>
    </LandingMediaPolicyProvider>
  );
}
