import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { landingConfiguration, landingContent } from "../../../model/landingContent";
import { sectionIds } from "../../../model/landingTypes";

// Todas as secoes ligadas: o teste nao depende do que estiver desligado no landing.json.
const allSections = {
  order: [...sectionIds],
  enabled: Object.fromEntries(sectionIds.map((id) => [id, true])) as typeof landingConfiguration.sections.enabled,
};
import { LandingPerformanceProvider } from "../../../controller/performance/LandingPerformanceProvider";
import { Theme3 } from "./Theme3";

const TIMEOUT = 30_000;
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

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
      <Theme3 content={content} configuration={{ ...landingConfiguration, theme: "theme3", sections: allSections }} />
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

describe("theme3", () => {
  it("apresenta no fechamento uma ilustração acessível do editor de topologia", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    renderTheme();
    expect(screen.getByRole("img", { name: /diagrama de topologia com cabo, splitter e cliente/i })).toBeTruthy();
  });
  it("no mobile fica estatico: conteudo visivel, sem marquee e sem barra de progresso", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const { container } = renderTheme();

    const root = container.querySelector('[data-landing-theme="theme3"]');
    expect(root?.getAttribute("data-t3-motion")).toBe("off");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // Todos os blocos ja nascem visiveis.
    const reveals = Array.from(container.querySelectorAll("[data-t3-reveal]"));
    expect(reveals.length).toBeGreaterThan(0);
    expect(reveals.every((element) => element.getAttribute("data-visible") === "true")).toBe(true);
    // Logos em grade, sem copia duplicada; sem barra de progresso.
    expect(container.querySelectorAll('[data-section-id="socialProof"] li[aria-hidden="true"]')).toHaveLength(0);
    expect(container.querySelector("[data-t3-progress]")).toBeNull();
  });

  it("produtos em abas trocam o painel por clique e pelas setas do teclado", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    renderTheme();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.length).toBe(landingContent.products.items.length);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");

    fireEvent.click(tabs[1]);
    expect(screen.getAllByRole("tab")[1].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(tabs[1].id);

    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowDown" });
    expect(screen.getAllByRole("tab")[2].getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "Home" });
    expect(screen.getAllByRole("tab")[0].getAttribute("aria-selected")).toBe("true");
  });

  it("ao rolar os textos ativa o produto que passa pelo centro da tela", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    vi.mocked(window.matchMedia).mockImplementation((query) => ({
      matches: query.includes("min-width"), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    renderTheme({ ...landingContent, products: { ...landingContent.products, metadata: { fixed: true } } });
    const tabs = screen.getAllByRole("tab");
    tabs.forEach((tab, index) => vi.spyOn(tab, "getBoundingClientRect").mockReturnValue({
      top: window.innerHeight / 2 + (index - 2) * 200 - 20, bottom: window.innerHeight / 2 + (index - 2) * 200 + 20,
      height: 40, width: 200, left: 0, right: 200, x: 0, y: 0, toJSON: () => ({}),
    }));
    fireEvent.scroll(window);
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
  });

  it("com fixed desligado a rolagem não altera o produto selecionado", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    vi.mocked(window.matchMedia).mockImplementation((query) => ({
      matches: query.includes("min-width"), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    renderTheme({ ...landingContent, products: { ...landingContent.products, metadata: { fixed: false } } });
    const tabs = screen.getAllByRole("tab");
    fireEvent.click(tabs[1]);
    fireEvent.scroll(window);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
  });

  it("cada secao numerada tem um ponto de chegada de fibra", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    const { container, unmount } = renderTheme();
    expect(container.querySelector('[data-landing-theme="theme3"]')?.getAttribute("data-t3-motion")).toBe("on");
    expect(container.querySelectorAll("[data-t3-fiber]").length).toBeGreaterThan(3);
    expect(container.querySelector("[data-t3-progress]")).toBeTruthy();
    unmount();
  });
});
