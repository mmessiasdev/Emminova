import { act, render, screen } from "@testing-library/react";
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
import { Theme5 } from "./Theme5";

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

const renderTheme = (content = landingContent) => render(
  <MemoryRouter>
    <LandingPerformanceProvider motion={landingConfiguration.motion}>
      <Theme5 content={content} configuration={{ ...landingConfiguration, theme: "theme5", sections: allSections }} />
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

describe("theme5", () => {
  afterEach(() => {
    vi.useRealTimers();
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });

  it("no mobile fica estatico: sem palcos, cena ou animacao do titulo", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const { container } = renderTheme();

    expect(container.querySelector('[data-landing-theme="theme5"]')?.getAttribute("data-t5-motion")).toBe("off");
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    for (const stage of ["tabs-stage", "gather-stage", "list-stage", "scene"]) {
      expect(container.querySelector(`[data-t5-${stage}]`)).toBeNull();
    }
    // Beneficios ja confirmados e produtos todos abertos.
    const rows = container.querySelectorAll("[data-t5-unified-row]");
    expect(rows.length).toBe(landingContent.benefits.items.length);
    rows.forEach((row) => expect(row.getAttribute("data-done")).toBe("true"));
    const products = container.querySelectorAll("[data-t5-list-item]");
    products.forEach((item) => expect(item.getAttribute("data-active")).toBe("true"));
  });

  it("no desktop monta palcos e cena, e desfaz tudo ao desmontar", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    const { container, unmount } = renderTheme();

    for (const stage of ["tabs-stage", "gather-stage", "list-stage", "scene"]) {
      expect(container.querySelector(`[data-t5-${stage}]`)).toBeTruthy();
    }
    expect(container.querySelectorAll("[data-t5-tab]").length).toBe(landingContent.howItWorks.items.length);
    expect(ScrollTrigger.getAll().length).toBeGreaterThan(4);

    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it("o trecho destacado do titulo alterna entre as palavras do hero.json", { timeout: TIMEOUT }, () => {
    vi.useFakeTimers();
    mockMatchMedia(false);
    const content = {
      ...landingContent,
      hero: {
        ...landingContent.hero,
        title: 'Sua loja, sua <span class="text-primary">vitrine.</span>',
        metadata: { ...landingContent.hero.metadata, rotatingWords: ["vitrine.", "marca."] },
      },
    };
    const { container } = renderTheme(content);
    const word = () => container.querySelector("h1 [aria-hidden]")?.textContent;
    // Leitores de tela continuam lendo a frase original.
    expect(container.querySelector("h1")?.textContent).toContain("vitrine.");
    expect(word()).toBe("vitrine.");
    act(() => { vi.advanceTimersByTime(2600 + 300); });
    expect(word()).toBe("marca.");
  });
});
