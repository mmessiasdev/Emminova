import { useId, type CSSProperties } from "react";
import type { LandingFloatingImage } from "../../../model/landingTypes";
import styles from "./theme4.module.css";

/**
 * Ilustracoes do theme4 (decorativas, aria-hidden), nas cores do branding.
 * - Jelly: forma "gelatinosa" com brilho e volume (lembra os objetos flutuantes da referencia).
 * - Hill: colina organica que sobe no palco de produtos.
 */

type Tone = "primary" | "accent";

const STAR = "M50 6C56 6 59 20 66 26C73 32 88 30 91 37C94 44 82 54 80 62C78 70 86 84 80 89C74 94 61 85 50 85C39 85 26 94 20 89C14 84 22 70 20 62C18 54 6 44 9 37C12 30 27 32 34 26C41 20 44 6 50 6Z";
const BLOB = "M52 8C72 6 92 22 92 46C92 70 76 92 50 92C26 92 8 74 8 50C8 28 30 10 52 8Z";
const PILL = "M30 14H70C82 14 92 30 92 50C92 70 82 86 70 86H30C18 86 8 70 8 50C8 30 18 14 30 14Z";
const SHAPES = { star: STAR, blob: BLOB, pill: PILL } as const;

export function Jelly({ shape = "star", tone = "primary" }: { shape?: keyof typeof SHAPES; tone?: Tone }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={styles.jelly} aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="30%" r="75%">
          <stop offset="0" className={styles[`jellyLight_${tone}`]} />
          <stop offset="0.55" className={styles[`jellyMid_${tone}`]} />
          <stop offset="1" className={styles[`jellyDeep_${tone}`]} />
        </radialGradient>
      </defs>
      <path d={SHAPES[shape]} fill={`url(#${id}-body)`} />
      <path d={SHAPES[shape]} className={styles.jellyRim} />
      <ellipse cx="38" cy="30" rx="14" ry="7" transform="rotate(-24 38 30)" className={styles.jellyShine} />
    </svg>
  );
}

/** Formas flutuantes: posicao em %, tamanho, profundidade (parallax do mouse/rolagem) e desfoque. */
export interface FloatSpec {
  x: number;
  y: number;
  size: number;
  depth: number;
  blur: number;
  rotate: number;
  shape: keyof typeof SHAPES;
  tone: Tone;
  /** Imagem escolhida no hero.json no lugar da forma. */
  image?: { url: string; alt: string };
}

export const HERO_FLOATS: FloatSpec[] = [
  { x: 4, y: 30, size: 150, depth: 1.6, blur: 6, rotate: -18, shape: "star", tone: "accent" },
  { x: 86, y: 52, size: 170, depth: 1.8, blur: 8, rotate: 22, shape: "star", tone: "accent" },
  { x: 14, y: 80, size: 190, depth: 2.2, blur: 10, rotate: 8, shape: "star", tone: "accent" },
  { x: 70, y: 52, size: 70, depth: 0.7, blur: 0, rotate: -12, shape: "star", tone: "accent" },
  { x: 30, y: 64, size: 64, depth: 0.6, blur: 0, rotate: 30, shape: "star", tone: "accent" },
  { x: 82, y: 82, size: 130, depth: 1.4, blur: 5, rotate: -30, shape: "blob", tone: "primary" },
  { x: 58, y: 14, size: 54, depth: 0.5, blur: 1, rotate: 14, shape: "pill", tone: "primary" },
];

export const CTA_FLOATS: FloatSpec[] = [
  { x: 6, y: 18, size: 90, depth: 1.2, blur: 3, rotate: -20, shape: "star", tone: "accent" },
  { x: 90, y: 70, size: 120, depth: 1.6, blur: 6, rotate: 18, shape: "star", tone: "accent" },
  { x: 80, y: 12, size: 54, depth: 0.6, blur: 0, rotate: 10, shape: "blob", tone: "primary" },
];

/**
 * Troca as formas pelas imagens do hero.json (`floating_images`). Cada imagem herda a posicao,
 * o tamanho e a profundidade da forma de mesmo indice, salvo os ajustes do proprio JSON.
 * Fotos ficam com metade do desfoque das formas, para nao virarem manchas.
 */
export function floatsFromImages(images: LandingFloatingImage[], layout: FloatSpec[]): FloatSpec[] {
  if (!images.length) return layout;
  return images.map((image, index) => {
    const base = layout[index % layout.length];
    // Depois de usar todas as posicoes padrao, desloca um pouco para nao sobrepor.
    const lap = Math.floor(index / layout.length);
    return {
      ...base,
      x: image.x ?? (base.x + lap * 9) % 100,
      y: image.y ?? (base.y + lap * 13) % 100,
      size: image.size ?? Math.round(base.size * 1.1),
      blur: image.blur ?? Math.round(base.blur / 2),
      rotate: image.rotate ?? base.rotate,
      image: { url: image.url, alt: image.alt },
    };
  });
}

export function Floats({ items, className = "" }: { items: FloatSpec[]; className?: string }) {
  return (
    <div className={`${styles.floats} ${className}`} aria-hidden data-t4-floats>
      {items.map((item, index) => (
        <span
          key={index}
          className={styles.float}
          data-t4-float={item.depth}
          style={{
            left: `${item.x}%`,
            top: `${item.y}%`,
            width: item.size,
            height: item.size,
            filter: item.blur ? `blur(${item.blur}px)` : undefined,
            "--t4-float-rotate": `${item.rotate}deg`,
            "--t4-float-delay": `${(index % 4) * -1.6}s`,
          } as CSSProperties}
        >
          <span className={styles.floatInner}>
            {item.image
              ? <img className={styles.floatImage} src={item.image.url} alt="" loading="eager" decoding="async" draggable={false} />
              : <Jelly shape={item.shape} tone={item.tone} />}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Colina organica (gramado estilizado) do palco de produtos. */
export function Hill() {
  return (
    <svg className={styles.hill} viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden focusable="false" data-t4-hill>
      <path className={styles.hillBack} d="M0 210C180 150 360 120 560 140C760 160 900 90 1100 100C1260 108 1360 150 1440 170V360H0Z" />
      <path className={styles.hillFront} d="M0 260C200 200 380 190 560 214C740 238 900 170 1080 176C1240 182 1360 220 1440 236V360H0Z" />
      <path className={styles.hillBlades} d="M60 250l6-22 4 21M180 226l5-20 5 19M330 214l6-24 3 23M500 214l5-20 4 20M690 226l6-22 4 21M860 196l5-21 5 20M1010 180l6-22 3 21M1170 186l5-20 4 19M1320 210l6-22 4 21" />
    </svg>
  );
}
