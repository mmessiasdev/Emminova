import type { ReactNode } from "react";

import { interpolateLandingText } from "./interpolateLandingText";
import styles from "./landingRichText.module.css";

type LandingColor = "primary" | "accent" | "muted" | "success" | "warning";

const colorClass: Record<LandingColor, string> = {
  primary: styles.primary,
  accent: styles.accent,
  muted: styles.muted,
  success: styles.success,
  warning: styles.warning,
};

const supportedMarkup = /<br\s*\/?\s*>|<span\b[^>]*\bclass=(["'])[^"']*\btext-(primary|accent|muted|success|warning)\b[^"']*\1[^>]*>(.*?)<\/span>/gis;

/**
 * Renders the small, editable markup supported in landing JSON files.
 * Only line breaks and semantic color tokens are interpreted; all other tags
 * remain plain text, avoiding arbitrary HTML execution from content files.
 */
export function LandingRichText({ text }: { text?: string }) {
  const value = interpolateLandingText(text ?? "");
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = supportedMarkup.exec(value))) {
    if (match.index > lastIndex) nodes.push(value.slice(lastIndex, match.index));

    if (match[0].toLowerCase().startsWith("<br")) {
      nodes.push(<br key={`break-${match.index}`} />);
    } else {
      const color = match[2] as LandingColor;
      nodes.push(
        <span key={`color-${match.index}`} className={colorClass[color]} data-landing-color={color}>
          {match[3]}
        </span>,
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < value.length) nodes.push(value.slice(lastIndex));
  return <>{nodes}</>;
}
