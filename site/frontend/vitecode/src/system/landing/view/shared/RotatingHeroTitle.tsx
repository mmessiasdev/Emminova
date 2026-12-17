import { useEffect, useRef, type HTMLAttributes } from "react";
import { interpolateLandingText } from "./interpolateLandingText";
import styles from "./rotatingHeroTitle.module.css";

/**
 * Titulo do hero com `rotating_words`: o trecho destacado (`<span class="text-primary">`) se
 * alterna com as palavras do hero.json. Sem destaque, sem palavras ou sem movimento permitido,
 * o titulo fica exatamente como no JSON.
 *
 * O `<h1>` e montado como HTML e a troca da palavra e feita direto no DOM (o React nao gerencia
 * os filhos). Assim a rotacao continua funcionando quando o tema anima o titulo com SplitText:
 * basta o tema passar `ignore: ROTATING_WORD_SELECTOR` para o trecho nao ser quebrado.
 */

export const ROTATING_WORD_SELECTOR = "[data-rotating-word]";

const HIGHLIGHT = /^(.*?)<span([^>]*\bclass="[^"]*\btext-primary\b[^"]*"[^>]*)>(.*?)<\/span>(.*)$/s;
const INTERVAL_MS = 2600;
const SWAP_MS = 280;
const LETTER_DELAY_MS = 35;

export type RotatingTitleClasses = Partial<Record<"slot" | "word" | "out" | "letter", string>>;

type Props = Omit<HTMLAttributes<HTMLHeadingElement>, "children" | "dangerouslySetInnerHTML"> & {
  html: string;
  words?: unknown;
  animate: boolean;
  /** Classes do tema que substituem as padrao (ex.: o theme5 tem o proprio visual). */
  classes?: RotatingTitleClasses;
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const plainText = (html: string) =>
  html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').trim();

/** Lista da rotacao: o trecho original primeiro, depois as palavras (sem repetir). */
export function rotatingWordList(highlight: string, words: unknown): string[] {
  const original = plainText(highlight);
  const extra = (Array.isArray(words) ? words : [])
    .filter((word): word is string => typeof word === "string")
    .map((word) => interpolateLandingText(word).trim())
    .filter(Boolean);
  return [...new Set([original, ...extra])].filter(Boolean);
}

/** Letras com atraso escalonado; cada palavra fica inteira (nao quebra no meio). */
function lettersHtml(word: string, letterClass: string): string {
  let position = 0;
  return word.split(/(\s+)/).map((part) => {
    if (!part) return "";
    if (/^\s+$/.test(part)) {
      position += part.length;
      return " ";
    }
    const letters = Array.from(part).map((char) => {
      const delay = position++ * LETTER_DELAY_MS;
      return `<span class="${letterClass}" style="animation-delay:${delay}ms">${escapeHtml(char)}</span>`;
    }).join("");
    return `<span class="${styles.wordChunk}">${letters}</span>`;
  }).join("");
}

export function RotatingHeroTitle({ html, words, animate, classes, ...rest }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  const match = HIGHLIGHT.exec(html);
  const list = match ? rotatingWordList(match[3], words) : [];
  const rotating = animate && list.length > 1;
  const css = {
    slot: classes?.slot ?? styles.slot,
    word: classes?.word ?? styles.word,
    out: classes?.out ?? styles.out,
    letter: classes?.letter ?? styles.letter,
  };
  const listKey = list.join("\u0000");

  useEffect(() => {
    if (!rotating) return undefined;
    let index = 0;
    let swap = 0;
    const timer = window.setInterval(() => {
      // Consulta a cada troca: o SplitText pode ter movido ou recriado o trecho.
      const word = ref.current?.querySelector<HTMLElement>(`${ROTATING_WORD_SELECTOR} [data-rotating-text]`);
      if (!word) return;
      word.classList.add(css.out);
      swap = window.setTimeout(() => {
        index = (index + 1) % list.length;
        word.innerHTML = lettersHtml(list[index], css.letter);
        word.classList.remove(css.out);
      }, SWAP_MS);
    }, INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(swap);
    };
    // listKey resume a lista; as classes so mudam com o tema.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotating, listKey, css.out, css.letter]);

  if (!match || !rotating) return <h1 ref={ref} {...rest} dangerouslySetInnerHTML={{ __html: html }} />;

  const [, before, attributes, highlight, after] = match;
  const slotAttributes = attributes.replace(/\bclass="/, `class="${css.slot} `);
  const titleHtml = `${before}<span data-rotating-word${slotAttributes}>`
    + `<span class="${styles.srOnly}">${highlight}</span>`
    // Todas as palavras ficam empilhadas (invisiveis) para o trecho ter a altura da mais longa:
    // trocar a palavra nao muda a altura do titulo.
    + `<span class="${styles.stack}" aria-hidden="true">`
    + list.map((word) => `<span class="${styles.sizer}">${escapeHtml(word)}</span>`).join("")
    + `<span class="${css.word}" data-rotating-text>${lettersHtml(list[0], css.letter)}</span>`
    + `</span></span>${after}`;
  return <h1 ref={ref} {...rest} dangerouslySetInnerHTML={{ __html: titleHtml }} />;
}
