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
import { Theme4 } from "./Theme4";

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
      <Theme4 content={landingContent} configuration={{ ...landingConfiguration, theme: "theme4", sections: allSections }} />
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

describe("theme4", () => {
  afterEach(() => {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });

  it("no mobile fica estatico: sem palcos de rolagem e com todo o conteudo", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const { container } = renderTheme();

    expect(container.querySelector('[data-landing-theme="theme4"]')?.getAttribute("data-t4-motion")).toBe("off");
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // Sem palcos fixos: hero, frase, depoimentos e produtos em layout normal.
    for (const stage of ["hero-stage", "statement-stage", "fan-stage", "product-stage"]) {
      expect(container.querySelector(`[data-t4-${stage}]`)).toBeNull();
    }
    // Produtos viram uma lista de cards com todos os itens.
    const products = container.querySelector('[data-section-id="products"]')!;
    expect(products.querySelectorAll("h3").length).toBe(landingContent.products.items.length);
    // Todos os depoimentos aparecem.
    const quotes = container.querySelectorAll('[data-section-id="testimonials"] blockquote');
    expect(quotes.length).toBe(landingContent.testimonials.items.filter((item) => item.quote).length);
  });

  it("no desktop monta os palcos de rolagem e desfaz tudo ao desmontar", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    const { container, unmount } = renderTheme();

    expect(container.querySelector('[data-landing-theme="theme4"]')?.getAttribute("data-t4-motion")).toBe("on");
    for (const stage of ["hero-stage", "statement-stage", "fan-stage", "product-stage"]) {
      expect(container.querySelector(`[data-t4-${stage}]`)).toBeTruthy();
    }
    expect(ScrollTrigger.getAll().length).toBeGreaterThan(5);
    // Card de compra: um item por produto e um indicador por item.
    const stage = container.querySelector("[data-t4-product-stage]")!;
    expect(stage.querySelectorAll("[data-t4-product]").length).toBe(landingContent.products.items.length);
    expect(stage.querySelectorAll("[data-t4-product-dot]").length).toBe(landingContent.products.items.length);

    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});
