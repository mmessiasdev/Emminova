import type { MotionIntensity } from "../../model/landingTypes";

export type LandingMotionIntensity = MotionIntensity | "none";

export interface LandingPerformanceInput {
  isMobile: boolean;
  prefersReducedMotion: boolean;
  configuredEnabled: boolean;
  intensity: MotionIntensity;
}

export interface LandingPerformanceState {
  isMobile: boolean;
  prefersReducedMotion: boolean;
  motionAllowed: boolean;
  motionIntensity: LandingMotionIntensity;
  scrollBehavior: ScrollBehavior;
}

export const landingMotionScale: Record<LandingMotionIntensity, number> = {
  none: 0,
  low: 0.7,
  medium: 1,
  high: 1.3,
};

export function resolveLandingPerformance(input: LandingPerformanceInput): LandingPerformanceState {
  const motionAllowed = input.configuredEnabled && !input.isMobile && !input.prefersReducedMotion;

  return {
    isMobile: input.isMobile,
    prefersReducedMotion: input.prefersReducedMotion,
    motionAllowed,
    motionIntensity: motionAllowed ? input.intensity : "none",
    scrollBehavior: motionAllowed ? "smooth" : "auto",
  };
}

