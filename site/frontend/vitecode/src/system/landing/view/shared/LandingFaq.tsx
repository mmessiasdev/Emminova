import { useId, useState, type ReactNode } from "react";
import type { LandingItem } from "../../model/landingTypes";
import { interpolateLandingText } from "./interpolateLandingText";

/** Classes de cada tema para as partes do acordeao. */
export interface LandingFaqClasses {
  list?: string;
  item?: string;
  question?: string;
  answer?: string;
  answerInner?: string;
  icon?: string;
}

interface LandingFaqProps {
  items: LandingItem[];
  classes: LandingFaqClasses;
  /** Pergunta aberta ao carregar (-1 = todas fechadas). */
  defaultOpen?: number;
  /** Deixa varias abertas ao mesmo tempo. */
  multiple?: boolean;
  /** Icone ao lado da pergunta (o tema gira/troca pelo `data-open`). */
  icon?: ReactNode;
  /** Prefixo numerado ("01") antes da pergunta. */
  numbered?: boolean;
  numberClassName?: string;
}

const text = (value?: string) => (value ? interpolateLandingText(value) : "");

/** Dados estruturados (schema.org FAQPage) para buscadores. */
export function faqStructuredData(items: LandingItem[]) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: text(item.title),
      acceptedAnswer: { "@type": "Answer", text: text(item.description) },
    })),
  }).replace(/</g, "\\u003c");
}

/**
 * Acordeao de perguntas frequentes usado por todos os temas.
 *
 * Acessivel: cada pergunta e um botao com `aria-expanded`/`aria-controls` e a resposta
 * e uma regiao rotulada pela pergunta. O estado vai em `data-open` (no item, botao e
 * resposta) para o CSS do tema animar; a resposta fica no DOM (busca da pagina e leitores).
 */
export function LandingFaq({
  items,
  classes,
  defaultOpen = 0,
  multiple = false,
  icon,
  numbered = false,
  numberClassName,
}: LandingFaqProps) {
  const baseId = useId();
  const [open, setOpen] = useState<string[]>(() => (items[defaultOpen] ? [items[defaultOpen].id] : []));

  const toggle = (id: string) => setOpen((current) => {
    if (current.includes(id)) return current.filter((entry) => entry !== id);
    return multiple ? [...current, id] : [id];
  });

  return (
    <>
      <ul className={classes.list} data-landing-faq>
        {items.map((item, index) => {
          const isOpen = open.includes(item.id);
          const buttonId = `${baseId}-q-${index}`;
          const panelId = `${baseId}-a-${index}`;
          return (
            <li key={item.id} className={classes.item} data-open={isOpen} data-landing-faq-item>
              <h3 style={{ margin: 0, font: "inherit" }}>
                <button
                  type="button"
                  id={buttonId}
                  className={classes.question}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  data-open={isOpen}
                  onClick={() => toggle(item.id)}
                >
                  {numbered && <span className={numberClassName} aria-hidden>{String(index + 1).padStart(2, "0")}</span>}
                  <span>{text(item.title)}</span>
                  {icon && <span className={classes.icon} aria-hidden>{icon}</span>}
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={classes.answer}
                data-open={isOpen}
              >
                <div className={classes.answerInner}>
                  <p>{text(item.description)}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqStructuredData(items) }} />
    </>
  );
}
