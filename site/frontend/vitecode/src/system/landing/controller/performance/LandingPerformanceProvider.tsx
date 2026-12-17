import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { LandingConfiguration } from "../../model/landingTypes";
import {
  landingMotionScale,
  resolveLandingPerformance,
  type LandingPerformanceState,
} from "./landingPerformance";

const MOBILE_QUERY = "(max-width: 767px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const LandingPerformanceContext = createContext<LandingPerformanceState | null>(null);

type PerformanceProps = {
  motion: LandingConfiguration["motion"];
  children: ReactNode;
};

function useMediaQuery(query: string) {
  const [mediaQuery] = useState<MediaQueryList | null>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query)
      : null,
  );
  const [matches, setMatches] = useState(() => mediaQuery?.matches ?? false);

  useEffect(() => {
    if (!mediaQuery) return undefined;
    const update = (event: MediaQueryListEvent | MediaQueryList) => setMatches(event.matches);
    update(mediaQuery);
    mediaQuery.addEventListener?.("change", update);
    if (!mediaQuery.addEventListener) mediaQuery.addListener(update);

    return () => {
      mediaQuery.removeEventListener?.("change", update);
      if (!mediaQuery.removeEventListener) mediaQuery.removeListener(update);
    };
  }, [mediaQuery]);

  return matches;
}

export function LandingPerformanceProvider({ motion, children }: PerformanceProps) {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const prefersReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const state = useMemo(
    () => resolveLandingPerformance({
      isMobile,
      prefersReducedMotion,
      configuredEnabled: motion.enabled,
      intensity: motion.intensity,
    }),
    [isMobile, motion.enabled, motion.intensity, prefersReducedMotion],
  );
  const style = {
    "--landing-motion-scale": landingMotionScale[state.motionIntensity],
  } as CSSProperties;

  return (
    <LandingPerformanceContext.Provider value={state}>
      <div
        data-landing-performance-root
        data-landing-mobile={String(state.isMobile)}
        data-landing-motion={state.motionAllowed ? "enabled" : "disabled"}
        style={style}
      >
        {children}
      </div>
    </LandingPerformanceContext.Provider>
  );
}

export function LandingPerformanceScope({ motion, children }: PerformanceProps) {
  const existing = useContext(LandingPerformanceContext);
  return existing
    ? <>{children}</>
    : <LandingPerformanceProvider motion={motion}>{children}</LandingPerformanceProvider>;
}

export function useLandingPerformance() {
  const state = useContext(LandingPerformanceContext);
  if (!state) throw new Error("useLandingPerformance must be used inside LandingPerformanceProvider");
  return state;
}

