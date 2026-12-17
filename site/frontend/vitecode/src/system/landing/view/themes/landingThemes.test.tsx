import { branding } from "@values/config/branding";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SectionId } from "../../model/landingTypes";
import { landingConfiguration, landingContent } from "../../model/landingContent";
import { themeIds } from "../../model/landingTypes";
import { loadLandingTheme } from "./themeRegistry";
import { mergeThemeStyles } from "./createTheme";
import { LandingThemeBoundary } from "./LandingThemeBoundary";
import { LandingPerformanceProvider } from "../../controller/performance/LandingPerformanceProvider";
import { landingPresentationStyle } from "./landingPresentation";

describe("landing themes", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it.each(themeIds.slice(1))("loads and renders %s from its own async module", async (themeId) => {
    const module = await loadLandingTheme(themeId);
    const Theme = module.default;

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Theme content={landingContent} configuration={{ ...landingConfiguration, theme: themeId }} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    expect(container.querySelector(`[data-landing-theme="${themeId}"]`)).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector("header")).toBeTruthy();
    expect(container.querySelector("footer")).toBeTruthy();
    expect(container.querySelector('[data-section-id="hero"]')).toBeTruthy();
  }, 30_000);

  it("loads theme1 as the preserved legacy module", async () => {
    const module = await loadLandingTheme("theme1");
    expect(module.themeId).toBe("theme1");
  }, 30_000);

  it("combines structural and theme-specific CSS classes", () => {
    expect(mergeThemeStyles({ root: "base-root", hero: "base-hero" }, { root: "theme-root" })).toEqual({
      root: "base-root theme-root",
      hero: "base-hero",
    });
  });

  it("publishes branding and media values as valid CSS custom properties", () => {
    const style = landingPresentationStyle({
      ...landingConfiguration,
      media: {
        resolution: { width: 1920, height: 1080 },
        fit: "cover",
      },
    }) as Record<string, string | number>;

    expect(style["--landing-light-background"]).toBe("#ffffff");
    expect(style["--landing-light-primary"]).toBe(branding.colors.light.primary);
    expect(style["--landing-dark-background"]).toBe("hsl(0 0% 0%)");
    expect(style["--landing-dark-border"]).toBe("hsl(0 0% 10%)");
    expect(style["--landing-gradient-primary"]).toBe("linear-gradient(135deg, #FF7700 0%, #FF7700 100%)");
    expect(style["--landing-media-width"]).toBe(1920);
    expect(style["--landing-media-height"]).toBe(1080);
    expect(style["--landing-media-ratio"]).toBe("1920 / 1080");
    expect(style["--landing-media-fit"]).toBe("cover");
  });

  it.each(themeIds.slice(1))("applies the universal branding and image contract to %s", async (themeId) => {
    const module = await loadLandingTheme(themeId);
    const Theme = module.default;
    const configuration = {
      ...landingConfiguration,
      theme: themeId,
      media: {
        resolution: { width: 1600, height: 900 },
        fit: "cover" as const,
      },
    };

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={configuration.motion}>
          <Theme content={landingContent} configuration={configuration} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    const root = container.querySelector(`[data-landing-theme="${themeId}"]`) as HTMLElement;
    const media = container.querySelector('[data-landing-media="content"]') as HTMLElement;

    expect(root.style.getPropertyValue("--landing-light-primary")).toBe(branding.colors.light.primary);
    expect(root.style.getPropertyValue("--landing-dark-primary")).toBe("#FF7700");
    expect(root.style.getPropertyValue("--landing-media-ratio")).toBe("1600 / 900");
    expect(media).toBeTruthy();
    expect(media).toHaveAttribute("width", "1600");
    expect(media).toHaveAttribute("height", "900");

  }, 30_000);

  it("does not render an enabled solution video section without a video URL", async () => {
    const module = await loadLandingTheme("theme2");
    const Theme = module.default;
    const content = {
      ...landingContent,
      solutionVideo: {
        ...landingContent.solutionVideo,
        enabled: true,
        media: {},
      },
    };

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Theme content={content} configuration={{
            ...landingConfiguration,
            theme: "theme2",
            sections: {
              order: ["hero", "solutionVideo"],
              enabled: { ...landingConfiguration.sections.enabled, solutionVideo: true },
            },
          }} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    expect(container.querySelector('[data-section-id="solutionVideo"]')).toBeNull();
  });

  it("does not render an enabled social proof section without companies", async () => {
    const module = await loadLandingTheme("theme2");
    const Theme = module.default;
    const content = {
      ...landingContent,
      socialProof: {
        ...landingContent.socialProof,
        items: [],
      },
    };

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Theme content={content} configuration={{
            ...landingConfiguration,
            theme: "theme2",
            sections: {
              order: ["hero", "socialProof"],
              enabled: { ...landingConfiguration.sections.enabled, socialProof: true },
            },
          }} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    expect(container.querySelector('[data-section-id="socialProof"]')).toBeNull();
  });

  it.each(["benefits", "howItWorks", "testimonials"] as const)(
    "does not render the enabled %s section without items",
    async (sectionId) => {
      const module = await loadLandingTheme("theme2");
      const Theme = module.default;
      const content = {
        ...landingContent,
        [sectionId]: { ...landingContent[sectionId], items: [] },
      };

      const { container } = render(
        <MemoryRouter>
          <LandingPerformanceProvider motion={landingConfiguration.motion}>
            <Theme content={content} configuration={{
              ...landingConfiguration,
              theme: "theme2",
              sections: {
                order: ["hero", sectionId],
                enabled: { ...landingConfiguration.sections.enabled, [sectionId]: true },
              },
            }} />
          </LandingPerformanceProvider>
        </MemoryRouter>,
      );

      expect(container.querySelector(`[data-section-id="${sectionId}"]`)).toBeNull();
    },
  );

  it("download sem app nas lojas: aparece com botoes proprios e some sem nenhum", async () => {
    const module = await loadLandingTheme("theme2");
    const Theme = module.default;
    const configuration = {
      ...landingConfiguration,
      theme: "theme2" as const,
      sections: {
        order: ["hero", "download"] as SectionId[],
        enabled: { ...landingConfiguration.sections.enabled, download: true },
      },
    };
    const renderWith = (content: typeof landingContent) => render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Theme content={content} configuration={configuration} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    const withActions = renderWith(landingContent);
    const download = withActions.container.querySelector('[data-section-id="download"]');
    expect(download).toBeTruthy();
    expect(download?.querySelector('a[href="/register"]')).toBeTruthy();
    withActions.unmount();

    const withoutActions = renderWith({ ...landingContent, download: { ...landingContent.download, actions: {} } });
    expect(withoutActions.container.querySelector('[data-section-id="download"]')).toBeNull();
  });

  it("falls back to theme1 for an unknown runtime value", async () => {
    const module = await loadLandingTheme("invalid-theme" as never);
    expect(module.themeId).toBe("theme1");
  }, 30_000);

  it("renders the selected hero on the first paint without a loading screen", () => {
    const { container } = render(<MemoryRouter><LandingThemeBoundary /></MemoryRouter>);

    expect(container.querySelector(`[data-landing-theme="${landingConfiguration.theme}"]`)).toBeTruthy();
    expect(container.querySelector('[data-section-id="hero"]')).toBeTruthy();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it("applies the mobile performance boundary to the selected theme", async () => {
    vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
      matches: query === "(max-width: 767px)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { container } = render(<MemoryRouter><LandingThemeBoundary /></MemoryRouter>);
    await waitFor(() => expect(container.querySelector("[data-landing-performance-root]")).toBeTruthy());
    const root = container.querySelector("[data-landing-performance-root]") as HTMLElement;
    expect(root).toHaveAttribute("data-landing-mobile", "true");
    expect(root).toHaveAttribute("data-landing-motion", "disabled");
    expect(root.style.getPropertyValue("--landing-motion-scale")).toBe("0");
  }, 30_000);
});
