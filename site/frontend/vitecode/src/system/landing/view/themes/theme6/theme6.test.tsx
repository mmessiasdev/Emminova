import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { landingConfiguration, landingContent } from "../../../model/landingContent";
import { sectionIds } from "../../../model/landingTypes";

// Todas as secoes ligadas: o teste nao depende do que estiver desligado no landing.json.
const allSections = {
  order: [...sectionIds],
  enabled: Object.fromEntries(sectionIds.map((id) => [id, true])) as typeof landingConfiguration.sections.enabled,
};
import { LandingPerformanceProvider } from "../../../controller/performance/LandingPerformanceProvider";
import { Theme6 } from "./Theme6";

const TIMEOUT = 30_000;

const mockMatchMedia = (mobile: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: mobile && query.includes("max-width"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

const renderTheme = () => render(
  <MemoryRouter>
    <LandingPerformanceProvider motion={landingConfiguration.motion}>
      <Theme6 content={landingContent} configuration={{ ...landingConfiguration, theme: "theme6", sections: allSections }} />
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

describe("theme6", () => {
  afterEach(() => {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });

  it("no mobile fica estatico: sem palco de passos e com todos os passos visiveis", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const { container } = renderTheme();

    expect(container.querySelector('[data-landing-theme="theme6"]')?.getAttribute("data-t6-motion")).toBe("off");
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector("[data-t6-stack]")).toBeNull();
    const panels = container.querySelectorAll("[data-t6-stack-panel]");
    expect(panels.length).toBe(landingContent.howItWorks.items.length);
    panels.forEach((panel) => expect(panel.getAttribute("data-active")).toBe("true"));
  });

  it("no desktop monta o palco de passos e desfaz tudo ao desmontar", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    const { container, unmount } = renderTheme();

    const stack = container.querySelector<HTMLElement>("[data-t6-stack]");
    expect(stack).toBeTruthy();
    expect(stack?.dataset.ready).toBe("true");
    const rows = container.querySelectorAll("[data-t6-stack-row]");
    expect(rows.length).toBe(landingContent.howItWorks.items.length);
    expect(rows[0].getAttribute("data-active")).toBe("true");
    expect(container.querySelectorAll("[data-t6-benefit]").length).toBe(landingContent.benefits.items.length);
    expect(ScrollTrigger.getAll().length).toBeGreaterThan(2);

    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});
