import { useState, type CSSProperties } from "react";
import { Menu, X } from "lucide-react";
import { branding } from "@values/config/branding";
import type { LandingAction as LandingActionData, LandingSection, SectionId, ThemeId } from "../../model/landingTypes";
import { LandingAction } from "../shared/LandingAction";
import { ThemeToggle } from "../shared/ThemeToggle";
import { LandingIcon } from "../shared/LandingIcon";
import { LandingMedia, LandingMediaPolicyProvider } from "../shared/LandingMedia";
import { HeroSideImage } from "../shared/HeroSideImage";
import { LandingFaq } from "../shared/LandingFaq";
import { interpolateLandingText } from "../shared/interpolateLandingText";
import { LandingRichText } from "../shared/LandingRichText";
import { sectionActions, visibleSectionIds } from "../shared/sectionVisibility";
import type { LandingThemeProps } from "./themeContract";
import { landingMotionScale } from "../../controller/performance/landingPerformance";
import { useLandingPerformance } from "../../controller/performance/LandingPerformanceProvider";
import { landingPresentationStyle } from "./landingPresentation";

type Classes = Record<string, string>;

const actions = sectionActions;
const actionClassName = (variant: LandingActionData["variant"], styles: Classes) => {
  if (variant === "primary") return styles.buttonPrimary;
  if (variant === "secondary") return styles.buttonSecondary;
  return styles.buttonGhost;
};

function SectionHeading({ section, styles }: { section: LandingSection; styles: Classes }) {
  return <div className={styles.sectionHeading}>
    {section.eyebrow && <span className={styles.eyebrow}><LandingRichText text={section.eyebrow} /></span>}
    {section.title && <h2><LandingRichText text={section.title} /></h2>}
    {section.description && <p><LandingRichText text={section.description} /></p>}
  </div>;
}

function GenericSection({ section, styles }: { section: LandingSection; styles: Classes }) {
  if (section.id === "hero") {
    return <section id="hero" data-section-id="hero" className={styles.hero}>
      <div className={styles.heroCopy}>
        {section.eyebrow && <span className={styles.eyebrow}><LandingRichText text={section.eyebrow} /></span>}
        <h1><LandingRichText text={section.title} /></h1>
        {section.description && <p><LandingRichText text={section.description} /></p>}
        <div className={styles.actions}>{actions(section).map((action) => <LandingAction key={action.label} action={action} className={actionClassName(action.variant, styles)} />)}</div>
      </div>
      {/* Imagem lateral com passos (side_image) tem prioridade sobre a midia do hero. */}
      {section.sideImage
        ? <div className={styles.heroSide}><HeroSideImage image={section.sideImage} /></div>
        : <div className={styles.heroMedia}>{section.media.primary && <LandingMedia media={section.media.primary} priority />}</div>}
    </section>;
  }

  if (section.id === "solutionVideo" || section.id === "aboutUs") {
    return <section id={section.id} data-section-id={section.id} className={`${styles.section} ${styles.split}`}>
      <div><SectionHeading section={section} styles={styles} /><div className={styles.actions}>{actions(section).map((action) => <LandingAction key={action.label} action={action} className={actionClassName(action.variant, styles)} />)}</div></div>
      <div className={styles.media}>{section.media.primary && <LandingMedia media={section.media.primary} />}</div>
    </section>;
  }

  if (section.id === "faq") {
    return <section id="faq" data-section-id="faq" className={styles.section}>
      <SectionHeading section={section} styles={styles} />
      <LandingFaq items={section.items} classes={{ list: styles.faqList, item: styles.faqItem, question: styles.faqQuestion, answer: styles.faqAnswer, answerInner: styles.faqAnswerInner, icon: styles.faqIcon }} icon="+" />
      <div className={styles.actions}>{actions(section).map((action) => <LandingAction key={action.label} action={action} className={actionClassName(action.variant, styles)} />)}</div>
    </section>;
  }

  return <section id={section.id} data-section-id={section.id} className={styles.section}>
    <SectionHeading section={section} styles={styles} />
    {section.items.length > 0 && <div className={styles.grid}>{section.items.map((item, index) => <article className={styles.card} key={item.id}>
      <span className={styles.cardIndex}>{String(index + 1).padStart(2, "0")}</span>
      {item.icon && <LandingIcon name={item.icon} />}
      {item.media?.primary && <LandingMedia media={item.media.primary} />}
      {item.quote && <blockquote><LandingRichText text={item.quote} /></blockquote>}
      {item.title && <h3><LandingRichText text={item.title} /></h3>}
      {item.name && !item.title && <h3><LandingRichText text={item.name} /></h3>}
      {item.description && <p><LandingRichText text={item.description} /></p>}
      {item.role && <small><LandingRichText text={item.role} />{item.company ? ` · ${item.company}` : ""}</small>}
    </article>)}</div>}
    <div className={styles.actions}>{actions(section).map((action) => <LandingAction key={action.label} action={action} className={actionClassName(action.variant, styles)} />)}</div>
  </section>;
}

export function ThemeRenderer({ themeId, styles, content, configuration }: LandingThemeProps & { themeId: ThemeId; styles: Classes }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { motionIntensity } = useLandingPerformance();
  const ordered = visibleSectionIds(content, configuration);
  const sectionStyle = {
    ...landingPresentationStyle(configuration),
    "--motion-scale": landingMotionScale[motionIntensity],
  } as CSSProperties;

  return <LandingMediaPolicyProvider policy={configuration.media}><div className={styles.root} data-landing-theme={themeId} style={sectionStyle}>
    <header className={styles.header}>
      <a className={styles.brand} href="/" aria-label={branding.name}><img src={branding.logo} alt="" /><span>{branding.name}</span></a>
      <button className={styles.menuButton} onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label="Abrir menu">{menuOpen ? <X /> : <Menu />}</button>
      <nav className={`${styles.nav} ${menuOpen ? styles.navOpen : ""}`} aria-label="Navegação principal">
        {content.header.navLinks.map((action) => <LandingAction key={action.label} action={action} className={actionClassName(action.variant, styles)} />)}
      </nav>
      <div className={styles.headerActions}>{Object.values(content.header.actions).filter(Boolean).map((action) => <LandingAction key={action!.label} action={action!} className={actionClassName(action!.variant, styles)} />)}{content.header.showChangeTheme && <ThemeToggle />}</div>
    </header>
    <main>{ordered.map((id: SectionId) => <GenericSection key={id} section={content[id]} styles={styles} />)}</main>
    <footer className={styles.footer}>
      <div className={styles.footerBrand}><img src={branding.logo} alt="" /><strong>{branding.name}</strong></div>
      <div className={styles.footerColumns}>{content.footer.columns.map((column) => <div key={column.title}><h3>{column.title}</h3>{column.links.map((action) => <LandingAction key={action.label} action={action} />)}</div>)}</div>
      <div className={styles.footerBottom}><span>{interpolateLandingText(content.footer.copyright)}</span>{content.footer.links.map((action) => <LandingAction key={action.label} action={action} />)}</div>
    </footer>
  </div></LandingMediaPolicyProvider>;
}
