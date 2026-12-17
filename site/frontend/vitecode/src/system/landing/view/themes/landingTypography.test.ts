import { createElement } from "react";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { LandingConfiguration } from "../../model/landingTypes";
import { landingConfiguration } from "../../model/landingContent";
import { LandingThemeBoundary } from "./LandingThemeBoundary";
import { landingPresentationStyle } from "./landingPresentation";

describe("landing typography", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(max-width: 767px)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    });
  });

  it("publishes the configured family as the only body and display font", () => {
    const configuration = {
      theme: "theme2",
      path: "/landing",
      fontFamily: "Plus Jakarta Sans",
      sections: { order: ["hero"], enabled: { hero: true } },
      motion: { enabled: true, intensity: "medium" },
      media: { resolution: { width: 1920, height: 1080 }, fit: "cover" },
    } as LandingConfiguration;

    const style = landingPresentationStyle(configuration) as Record<string, string | number>;

    expect(style.fontFamily).toBe('"Plus Jakarta Sans", system-ui, sans-serif');
    expect(style["--font-body"]).toBe('"Plus Jakarta Sans", system-ui, sans-serif');
    expect(style["--font-display"]).toBe('"Plus Jakarta Sans", system-ui, sans-serif');
  });

  it('"system" usa a fonte do sistema: nao define fonte propria na landing', () => {
    const configuration = {
      theme: "theme2",
      path: "/landing",
      fontFamily: "system",
      sections: { order: ["hero"], enabled: { hero: true } },
      motion: { enabled: true, intensity: "medium" },
      media: { resolution: { width: 1920, height: 1080 }, fit: "cover" },
    } as LandingConfiguration;

    const style = landingPresentationStyle(configuration) as Record<string, string | number>;

    expect(style.fontFamily).toBeUndefined();
    expect(style["--font-body"]).toBeUndefined();
    expect(style["--font-display"]).toBeUndefined();
  });

  it("installs the configured typography above the selected theme", async () => {
    const view = render(createElement(MemoryRouter, null, createElement(LandingThemeBoundary)));

    await waitFor(
      () => expect(view.container.querySelector("[data-landing-theme]")).toBeTruthy(),
      { timeout: 10_000 },
    );
    const typography = view.container.querySelector("[data-landing-typography]") as HTMLElement | null;

    expect(typography).toBeTruthy();
    // Segue o landing.json: "system" nao define fonte; um nome de fonte define as duas variaveis.
    const configured = landingConfiguration.fontFamily.trim();
    if (configured.toLowerCase() === "system") expect(typography?.style.getPropertyValue("--font-body")).toBe("");
    else expect(typography?.style.getPropertyValue("--font-body")).toContain(configured);
    expect(typography?.querySelector("[data-landing-theme]")).toBeTruthy();
    view.unmount();
  }, 30_000);
});
