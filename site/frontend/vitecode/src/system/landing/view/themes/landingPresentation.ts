import type { CSSProperties } from "react";
import { branding } from "@values/config/branding";
import type { LandingConfiguration } from "../../model/landingTypes";

type Palette = Record<string, string | undefined>;
type LandingStyle = CSSProperties & Record<`--${string}`, string | number>;
const contrastFallbacks = [branding.colors.light.foreground, branding.colors.light.background];

const hslChannels = /^-?(?:\d+(?:\.\d+)?)(?:deg|rad|grad|turn)?\s+-?(?:\d+(?:\.\d+)?)%\s+-?(?:\d+(?:\.\d+)?)%(?:\s*\/\s*(?:\d+(?:\.\d+)?%?))?$/i;

function cssColor(value: string | undefined, fallback: string) {
  const color = value?.trim() || fallback;
  return hslChannels.test(color) ? `hsl(${color})` : color;
}

/** Valor de `font-family` no landing.json que usa a mesma fonte do resto do sistema. */
export const SYSTEM_FONT = "system";

export function landingTypographyStyle(configuration: LandingConfiguration): LandingStyle {
  // "system": a landing nao impoe fonte e herda a do sistema (--font-body/--font-display do
  // index.css, as mesmas das telas do app).
  if (configuration.fontFamily.trim().toLowerCase() === SYSTEM_FONT) return {};
  const family = configuration.fontFamily.trim().replace(/["']/g, "") || "Plus Jakarta Sans";
  const stack = `"${family}", system-ui, sans-serif`;
  return {
    fontFamily: stack,
    "--font-body": stack,
    "--font-display": stack,
  };
}

type Rgb = [number, number, number];

/** Converte cores do branding (#hex, rgb(), hsl() ou canais HSL "h s% l%") em RGB 0-255. */
export function parseColor(value: string | undefined): Rgb | null {
  const color = value?.trim();
  if (!color) return null;
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? hex[1].split("").map((d) => d + d).join("") : hex[1];
    return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16)) as Rgb;
  }
  const rgb = color.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  const hsl = color.replace(/^hsla?\(|\)$/gi, "").match(/^(-?[\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i);
  if (hsl) {
    const h = ((Number(hsl[1]) % 360) + 360) % 360 / 360;
    const sat = Number(hsl[2]) / 100;
    const lig = Number(hsl[3]) / 100;
    const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
    const p2 = 2 * lig - q;
    const channel = (t: number) => {
      const x = (t + 1) % 1;
      if (x < 1 / 6) return p2 + (q - p2) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p2 + (q - p2) * (2 / 3 - x) * 6;
      return p2;
    };
    return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)].map((v) => Math.round(v * 255)) as Rgb;
  }
  return null;
}

const luminance = ([r, g, b]: Rgb) => {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** Contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Cor de texto legivel sobre `surface`: entre as cores do proprio branding (texto e fundo),
 * a de maior contraste; se nenhuma chega a 4.5:1, usa preto ou branco puro.
 */
export function readableOn(surface: string | undefined, candidates: (string | undefined)[]): string {
  const base = parseColor(surface);
  const options = candidates.filter(Boolean) as string[];
  if (!base) return options[0] ?? branding.colors.light.foreground;
  const scored = [...options, ...contrastFallbacks]
    .map((color) => ({ color, rgb: parseColor(color) }))
    .filter((option): option is { color: string; rgb: Rgb } => Boolean(option.rgb))
    .map((option) => ({ ...option, ratio: contrastRatio(base, option.rgb) }));
  const brand = scored.slice(0, options.length).sort((x, y) => y.ratio - x.ratio)[0];
  if (brand && brand.ratio >= 4.5) return brand.color;
  return scored.sort((x, y) => y.ratio - x.ratio)[0]?.color ?? branding.colors.light.foreground;
}

export function landingPresentationStyle(configuration: LandingConfiguration): LandingStyle {
  const light = branding.colors.light as Palette;
  const dark = branding.colors.dark as Palette;
  const { width, height } = configuration.media.resolution;
  const lightBackground = cssColor(light.background, branding.colors.light.background);
  const lightForeground = cssColor(light.foreground, branding.colors.light.foreground);
  const darkBackground = cssColor(dark.background, branding.colors.dark.background);
  const darkForeground = cssColor(dark.foreground, branding.colors.dark.foreground);

  return {
    ...landingTypographyStyle(configuration),
    "--landing-light-background": lightBackground,
    "--landing-light-foreground": lightForeground,
    "--landing-light-primary": cssColor(light.primary, lightForeground),
    "--landing-light-secondary": cssColor(light.secondary, lightBackground),
    "--landing-light-accent": cssColor(light.accent, light.primary || lightForeground),
    "--landing-light-muted": cssColor(light.mutedForeground, `color-mix(in srgb, ${lightForeground} 65%, ${lightBackground})`),
    "--landing-light-success": cssColor(light.success, light.primary || lightForeground),
    "--landing-light-warning": cssColor(light.warning, light.accent || lightForeground),
    "--landing-light-border": cssColor(light.border, light.secondary || lightForeground),
    "--landing-dark-background": darkBackground,
    "--landing-dark-foreground": darkForeground,
    "--landing-dark-primary": cssColor(dark.primary, darkForeground),
    "--landing-dark-secondary": cssColor(dark.secondary, darkBackground),
    "--landing-dark-accent": cssColor(dark.accent, dark.primary || darkForeground),
    "--landing-dark-muted": cssColor(dark.mutedForeground, `color-mix(in srgb, ${darkForeground} 65%, ${darkBackground})`),
    "--landing-dark-success": cssColor(dark.success, light.success || dark.primary || darkForeground),
    "--landing-dark-warning": cssColor(dark.warning, light.warning || dark.accent || darkForeground),
    "--landing-dark-border": cssColor(dark.border, dark.secondary || darkForeground),
    // Texto sobre a cor primaria/destaque: escolhido pelo contraste com a cor do branding.
    "--landing-light-on-primary": readableOn(cssColor(light.primary, lightForeground), [lightForeground, lightBackground]),
    "--landing-light-on-accent": readableOn(cssColor(light.accent, light.primary || lightForeground), [lightForeground, lightBackground]),
    "--landing-dark-on-primary": readableOn(cssColor(dark.primary, darkForeground), [darkBackground, darkForeground]),
    "--landing-dark-on-accent": readableOn(cssColor(dark.accent, dark.primary || darkForeground), [darkBackground, darkForeground]),
    "--landing-gradient-primary": branding.colors.gradients.primary,
    "--landing-shadow-glow": branding.colors.gradients.glow,
    "--landing-media-width": width,
    "--landing-media-height": height,
    "--landing-media-ratio": `${width} / ${height}`,
    "--landing-media-fit": configuration.media.fit,
  };
}
