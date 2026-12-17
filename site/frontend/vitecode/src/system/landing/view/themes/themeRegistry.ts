import type { ThemeId } from "../../model/landingTypes";
import type { LandingThemeModule } from "./themeContract";
import Theme1, { Shell as Theme1Shell } from "./theme1";
import Theme2, { Shell as Theme2Shell } from "./theme2";
import Theme3, { Shell as Theme3Shell } from "./theme3";
import Theme4, { Shell as Theme4Shell } from "./theme4";
import Theme5, { Shell as Theme5Shell } from "./theme5";
import Theme6, { Shell as Theme6Shell } from "./theme6";

/** Os temas precisam estar prontos no primeiro render, sem uma tela vazia entre chunks. */
const themeModules: Record<ThemeId, LandingThemeModule> = {
  theme1: { default: Theme1, themeId: "theme1", Shell: Theme1Shell },
  theme2: { default: Theme2, themeId: "theme2", Shell: Theme2Shell },
  theme3: { default: Theme3, themeId: "theme3", Shell: Theme3Shell },
  theme4: { default: Theme4, themeId: "theme4", Shell: Theme4Shell },
  theme5: { default: Theme5, themeId: "theme5", Shell: Theme5Shell },
  theme6: { default: Theme6, themeId: "theme6", Shell: Theme6Shell },
};

export function resolveLandingTheme(themeId: ThemeId): LandingThemeModule {
  return themeModules[themeId] ?? themeModules.theme1;
}

/** Mantem a API assíncrona para consumidores existentes, sem atrasar o primeiro render. */
export function loadLandingTheme(themeId: ThemeId): Promise<LandingThemeModule> {
  return Promise.resolve(resolveLandingTheme(themeId));
}
