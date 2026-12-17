import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { landingConfiguration, landingContent } from "../../model/landingContent";
import {
  LandingPerformanceProvider,
  useLandingPerformance,
} from "../../controller/performance/LandingPerformanceProvider";
import { resolveLandingTheme } from "./themeRegistry";
import { landingTypographyStyle } from "./landingPresentation";
import { findSection } from "../shared/landingPath";
import "./landingMotion.css";
import { useLocation } from "react-router-dom";

function PerformanceMotionConfig({ children }: { children: ReactNode }) {
  const { motionAllowed } = useLandingPerformance();
  const location = useLocation();

  useEffect(() => {
    const state = location.state as { scrollTo?: string } | null;
    if (!state?.scrollTo) return undefined;
    // Chegando de outra pagina (ex.: "Preços" no /help): vai direto a secao, sem rolar
    // a landing inteira. A segunda chamada corrige a posicao depois que as animacoes de
    // rolagem recalculam a altura dos palcos.
    const jump = () => findSection(state.scrollTo!)?.scrollIntoView({ behavior: "auto" });
    const timers = [window.setTimeout(jump, 100), window.setTimeout(jump, 700)];
    window.history.replaceState({}, document.title);
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [location]);
  return (
    <MotionConfig
      reducedMotion={motionAllowed ? "never" : "always"}
      transition={motionAllowed ? undefined : { duration: 0 }}
    >
      {children}
    </MotionConfig>
  );
}

export function LandingThemeBoundary() {
  const { default: Theme } = resolveLandingTheme(landingConfiguration.theme);

  return (
    <LandingPerformanceProvider motion={landingConfiguration.motion}>
      <PerformanceMotionConfig>
        <div data-landing-typography style={landingTypographyStyle(landingConfiguration)}>
          <Theme content={landingContent} configuration={landingConfiguration} />
        </div>
      </PerformanceMotionConfig>
    </LandingPerformanceProvider>
  );
}
