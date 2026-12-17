import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type { LandingItem, LandingPricingPlan, LandingSection, LandingStat } from "../../model/landingTypes";
import { LandingAction } from "./LandingAction";
import { LandingIcon } from "./LandingIcon";
import { LandingMedia } from "./LandingMedia";
import { interpolateLandingText } from "./interpolateLandingText";

/**
 * Estrutura das secoes showcase, techFeatures e pricing, comum a todos os temas.
 * Cada tema passa as proprias classes (e atributos de animacao em `reveal`), como no LandingFaq.
 */

type Classes<K extends string> = Partial<Record<K, string>>;
/** Atributos extras em cada bloco animavel (ex.: `{ "data-t6-reveal": "" }`). */
type Reveal = Record<string, string>;

const text = (value?: string) => (value ? interpolateLandingText(value) : "");
const pad = (index: number) => String(index + 1).padStart(2, "0");

export const sectionStats = (section: LandingSection) =>
  (Array.isArray(section.metadata?.stats) ? section.metadata?.stats as LandingStat[] : []);

export const sectionPlan = (section: LandingSection) => section.metadata?.plan as LandingPricingPlan | undefined;

// ------------------------------------------------------------------ showcase

/** Linhas alternadas imagem + texto. `data-side` = lado da imagem (imagePos do JSON, ou alternado). */
export function LandingShowcaseRows({
  items,
  classes,
  reveal,
}: {
  items: LandingItem[];
  classes: Classes<"list" | "row" | "media" | "copy" | "number" | "label">;
  reveal?: Reveal;
}) {
  return (
    <div className={classes.list}>
      {items.map((item, index) => {
        const position = item.metadata?.imagePosition;
        const side = position === "left" || position === "right" ? position : index % 2 ? "left" : "right";
        return (
          <article key={item.id} className={classes.row} data-side={side} {...reveal}>
            {item.media?.primary && (
              <div className={classes.media}><LandingMedia media={item.media.primary} /></div>
            )}
            <div className={classes.copy}>
              <span className={classes.number}>{pad(index)}</span>
              {item.label && <span className={classes.label}>{text(item.label)}</span>}
              {item.title && <h3>{text(item.title)}</h3>}
              {item.description && <p>{text(item.description)}</p>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ techFeatures

export function LandingFeatureGrid({
  section,
  classes,
  reveal,
}: {
  section: LandingSection;
  classes: Classes<"grid" | "item" | "icon" | "stats" | "stat" | "statValue" | "statLabel">;
  reveal?: Reveal;
}) {
  const stats = sectionStats(section);
  return (
    <>
      <div className={classes.grid}>
        {section.items.map((item) => (
          <article key={item.id} className={classes.item} {...reveal}>
            {item.icon && <span className={classes.icon}><LandingIcon name={item.icon} /></span>}
            {item.title && <h3>{text(item.title)}</h3>}
            {item.description && <p>{text(item.description)}</p>}
          </article>
        ))}
      </div>
      {stats.length > 0 && (
        <dl className={classes.stats}>
          {stats.map((stat) => (
            <div key={stat.value} className={classes.stat} {...reveal}>
              <dt className={classes.statValue}>{text(stat.value)}</dt>
              <dd className={classes.statLabel}>{text(stat.label)}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

// ------------------------------------------------------------------ pricing

export function LandingPricingCard({
  section,
  classes,
  reveal,
  icon = <Check size={14} />,
}: {
  section: LandingSection;
  classes: Classes<
    "card" | "badge" | "name" | "description" | "priceRow" | "price" | "period" | "note" | "cta"
    | "features" | "feature" | "check" | "footer" | "footerLink"
  >;
  reveal?: Reveal;
  icon?: ReactNode;
}) {
  const plan = sectionPlan(section);
  if (!plan) return null;
  const footerNote = typeof section.metadata?.footerNote === "string" ? section.metadata.footerNote : "";
  return (
    <>
      <article className={classes.card} {...reveal}>
        {plan.badge && <span className={classes.badge}>{text(plan.badge)}</span>}
        <h3 className={classes.name}>{text(plan.name)}</h3>
        {plan.description && <p className={classes.description}>{text(plan.description)}</p>}
        <p className={classes.priceRow}>
          <span className={classes.price}>{plan.currencySymbol} {plan.price}</span>
          {plan.period && <span className={classes.period}>{plan.period}</span>}
        </p>
        {plan.note && <p className={classes.note}>{text(plan.note)}</p>}
        {section.actions.primary && <LandingAction action={section.actions.primary} className={classes.cta} />}
        {section.items.length > 0 && (
          <ul className={classes.features}>
            {section.items.map((item) => (
              <li key={item.id} className={classes.feature}>
                <span className={classes.check} aria-hidden>{icon}</span>
                {text(item.title)}
              </li>
            ))}
          </ul>
        )}
      </article>
      {(footerNote || section.actions.secondary) && (
        <p className={classes.footer}>
          {footerNote && <>{text(footerNote)} </>}
          {section.actions.secondary && <LandingAction action={section.actions.secondary} className={classes.footerLink} />}
        </p>
      )}
    </>
  );
}
