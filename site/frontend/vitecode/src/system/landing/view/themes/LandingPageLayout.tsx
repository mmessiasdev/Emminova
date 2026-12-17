import { type ReactNode } from "react";
import { landingConfiguration, landingContent } from "../../model/landingContent";
import {
  LandingPerformanceScope,
  useLandingPerformance,
} from "../../controller/performance/LandingPerformanceProvider";
import { useScrollAnimation } from "../../controller/hooks/useScrollAnimation";
import { useGsapLanding } from "../../controller/hooks/useGsapLanding";
import { resolveLandingTheme } from "./themeRegistry";
import "./landingMotion.css";

/**
 * Entradas dos componentes das páginas (`data-scroll-animate`, `data-reveal`), as mesmas do
 * PublicLayout. Fica depois do conteúdo para os efeitos rodarem com ele já montado.
 */
function PageEffects() {
  const { motionAllowed } = useLandingPerformance();
  useScrollAnimation(motionAllowed);
  useGsapLanding(motionAllowed);
  return null;
}

/**
 * Layout das páginas avulsas da landing (/help, /contact, /contact/demo...).
 * Usa o header, o footer, o fundo e a tipografia do tema configurado no landing.json,
 * para que todas as rotas públicas sigam o mesmo tema da landing.
 */
export function LandingPageLayout({ children }: { children: ReactNode }) {
  const { Shell, themeId } = resolveLandingTheme(landingConfiguration.theme);
  return (
    <LandingPerformanceScope motion={landingConfiguration.motion}>
      <Shell content={landingContent} configuration={landingConfiguration} page>
        {children}
        {/* O PublicLayout (theme1) ja roda essas entradas. */}
        {themeId !== "theme1" && <PageEffects />}
      </Shell>
    </LandingPerformanceScope>
  );
}
