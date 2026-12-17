import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LandingPerformanceProvider,
  LandingPerformanceScope,
  useLandingPerformance,
} from "./LandingPerformanceProvider";
import { resolveLandingPerformance } from "./landingPerformance";

type MediaController = {
  set: (query: string, matches: boolean) => void;
  listenerCount: () => number;
};

function installMatchMedia(initial: Record<string, boolean>): MediaController {
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();
  const values = new Map(Object.entries(initial));

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn((query: string) => {
      const queryListeners = listeners.get(query) ?? new Set();
      listeners.set(query, queryListeners);
      return {
        get matches() { return values.get(query) ?? false; },
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => queryListeners.add(listener),
        removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => queryListeners.delete(listener),
        addListener: (listener: (event: MediaQueryListEvent) => void) => queryListeners.add(listener),
        removeListener: (listener: (event: MediaQueryListEvent) => void) => queryListeners.delete(listener),
        dispatchEvent: () => true,
      };
    }),
  });

  return {
    set(query, matches) {
      values.set(query, matches);
      for (const listener of listeners.get(query) ?? []) {
        listener({ matches, media: query } as MediaQueryListEvent);
      }
    },
    listenerCount: () => [...listeners.values()].reduce((total, entries) => total + entries.size, 0),
  };
}

function Probe() {
  const state = useLandingPerformance();
  return <output>{JSON.stringify(state)}</output>;
}

afterEach(() => vi.restoreAllMocks());

describe("landing performance policy", () => {
  it("resolves mobile, reduced motion, configuration and desktop intensity in priority order", () => {
    expect(resolveLandingPerformance({ isMobile: true, prefersReducedMotion: false, configuredEnabled: true, intensity: "high" }))
      .toMatchObject({ motionAllowed: false, motionIntensity: "none", scrollBehavior: "auto" });
    expect(resolveLandingPerformance({ isMobile: false, prefersReducedMotion: true, configuredEnabled: true, intensity: "high" }).motionAllowed)
      .toBe(false);
    expect(resolveLandingPerformance({ isMobile: false, prefersReducedMotion: false, configuredEnabled: false, intensity: "medium" }).motionAllowed)
      .toBe(false);
    expect(resolveLandingPerformance({ isMobile: false, prefersReducedMotion: false, configuredEnabled: true, intensity: "low" }))
      .toMatchObject({ motionAllowed: true, motionIntensity: "low", scrollBehavior: "smooth" });
  });

  it("publishes attributes, reacts to media changes and cleans its listeners", () => {
    const media = installMatchMedia({ "(max-width: 767px)": true, "(prefers-reduced-motion: reduce)": false });
    const { container, unmount } = render(
      <LandingPerformanceProvider motion={{ enabled: true, intensity: "high" }}>
        <Probe />
      </LandingPerformanceProvider>,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("data-landing-mobile", "true");
    expect(root).toHaveAttribute("data-landing-motion", "disabled");
    expect(root.style.getPropertyValue("--landing-motion-scale")).toBe("0");
    expect(media.listenerCount()).toBe(2);

    act(() => media.set("(max-width: 767px)", false));
    expect(root).toHaveAttribute("data-landing-motion", "enabled");
    expect(screen.getByText(/"motionIntensity":"high"/)).toBeTruthy();

    unmount();
    expect(media.listenerCount()).toBe(0);
  });

  it("does not create duplicate media listeners inside an existing provider", () => {
    const media = installMatchMedia({});
    render(
      <LandingPerformanceProvider motion={{ enabled: true, intensity: "medium" }}>
        <LandingPerformanceScope motion={{ enabled: true, intensity: "high" }}>
          <Probe />
        </LandingPerformanceScope>
      </LandingPerformanceProvider>,
    );

    expect(media.listenerCount()).toBe(2);
    expect(window.matchMedia).toHaveBeenCalledTimes(2);
  });
});
