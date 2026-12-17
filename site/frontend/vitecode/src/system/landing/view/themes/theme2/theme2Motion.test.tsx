import { render } from "@testing-library/react";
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
import { Theme2 } from "./Theme2";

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

const renderTheme = (contentOverride = landingContent) => render(
  <MemoryRouter>
    <LandingPerformanceProvider motion={landingConfiguration.motion}>
      <Theme2 content={contentOverride} configuration={{ ...landingConfiguration, theme: "theme2", sections: allSections }} />
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

// Montar o tema com GSAP leva alguns segundos no jsdom: mesmo limite dos outros testes de tema.
const TIMEOUT = 30_000;

describe("theme2 motion", () => {
  afterEach(() => {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });

  it("nao cria animacoes no mobile e deixa o conteudo no estado final", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const { container } = renderTheme();

    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(container.querySelector('[data-landing-theme="theme2"]')).toBeTruthy();
    // Sem SplitText: o titulo continua com o texto original.
    expect(container.querySelector("h1")?.querySelectorAll("div").length).toBe(0);
    // Sem marquee: os logos aparecem uma vez so, em grade.
    const logos = container.querySelectorAll('[data-section-id="socialProof"] li');
    expect(logos.length).toBe(landingContent.socialProof.items.length);
    // Passos com a imagem junto de cada passo, sem midia fixa.
    expect(container.querySelector("[data-t2-step-media]")).toBeNull();
  });

  it("cria os gatilhos de rolagem no desktop e remove tudo ao desmontar", { timeout: TIMEOUT }, () => {
    mockMatchMedia(false);
    const { unmount, container } = renderTheme();

    expect(ScrollTrigger.getAll().length).toBeGreaterThan(0);
    // Marquee duplica os logos, com a copia escondida de leitores de tela.
    const hiddenCopies = container.querySelectorAll('[data-section-id="socialProof"] li[aria-hidden="true"]');
    expect(hiddenCopies.length).toBe(landingContent.socialProof.items.length);

    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it("respeita o text_align do hero.json", { timeout: TIMEOUT }, () => {
    mockMatchMedia(true);
    const align = (value: string) => renderTheme({
      ...landingContent,
      hero: { ...landingContent.hero, metadata: { textAlign: value } },
    });

    const center = align("center");
    expect(center.container.querySelector('[data-section-id="hero"]')?.className).toMatch(/heroAlignCenter/);
    center.unmount();

    const left = align("left");
    expect(left.container.querySelector('[data-section-id="hero"]')?.className).not.toMatch(/heroAlign/);
  });

  it("toca video no fundo do hero so com movimento liberado", { timeout: TIMEOUT }, () => {
    const content = {
      ...landingContent,
      hero: {
        ...landingContent.hero,
        media: { primary: { url: "/hero.mp4", type: "video" as const, alt: "Fundo", poster: "/hero-poster.jpg" } },
      },
    };

    mockMatchMedia(false);
    const desktop = renderTheme(content);
    const video = desktop.container.querySelector<HTMLVideoElement>('[data-section-id="hero"] video');
    expect(video?.autoplay).toBe(true);
    expect(video?.muted).toBe(true);
    desktop.unmount();

    mockMatchMedia(true);
    const mobile = renderTheme(content);
    expect(mobile.container.querySelector('[data-section-id="hero"] video')).toBeNull();
    expect(mobile.container.querySelector('[data-section-id="hero"] img')?.getAttribute("src")).toBe("/hero-poster.jpg");
  });
});
