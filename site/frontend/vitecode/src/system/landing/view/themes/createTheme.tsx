import { ThemeRenderer } from "./ThemeRenderer";
import type { LandingThemeProps } from "./themeContract";
import type { ThemeId } from "../../model/landingTypes";
import base from "./themeBase.module.css";

export function mergeThemeStyles(baseStyles: Record<string, string>, themeStyles: Record<string, string>) {
  const keys = new Set([...Object.keys(baseStyles), ...Object.keys(themeStyles)]);
  return Object.fromEntries(
    [...keys].map((key) => [key, [baseStyles[key], themeStyles[key]].filter(Boolean).join(" ")]),
  );
}

export function createTheme(themeId: ThemeId, themeStyles: Record<string, string>) {
  const styles = mergeThemeStyles(base, themeStyles);
  return function LandingTheme(props: LandingThemeProps) {
    return <ThemeRenderer {...props} themeId={themeId} styles={styles} />;
  };
}
