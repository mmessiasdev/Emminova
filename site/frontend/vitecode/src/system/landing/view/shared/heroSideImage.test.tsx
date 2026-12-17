import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { landingConfiguration, landingContent, parseSideImage } from "../../model/landingContent";
import { themeIds } from "../../model/landingTypes";
import { LandingPerformanceProvider } from "../../controller/performance/LandingPerformanceProvider";
import { loadLandingTheme } from "../themes/themeRegistry";
import { HeroSideImage } from "./HeroSideImage";
import heroData from "@values/data/hero.json";

const image = parseSideImage({
  url: "/loja.png",
  alt: "Loja",
  caption: "Legenda",
  steps: [
    { x: 20, y: 30, title: "Banner", description: "O banner da loja." },
    { x: "75%", y: 140, description: "Fora do limite vira 100." },
    { x: 10, y: 10, title: "Sem descricao" },
    { x: "abc", y: 10, description: "Coordenada invalida." },
  ],
})!;

const carouselImage = parseSideImage({
  slide_duration_ms: 2_000,
  slides: [
    { url: "/primeiro.png", alt: "Primeiro slide", steps: [{ x: 20, y: 30, description: "Primeiro passo" }] },
    { url: "/segundo.png", alt: "Segundo slide", steps: [{ x: 70, y: 60, description: "Segundo passo" }] },
  ],
})!;

describe("side_image no hero.json", () => {
  it("valida, limita as coordenadas e numera pela ordem", () => {
    expect(image.media).toMatchObject({ url: "/loja.png", alt: "Loja", type: "image" });
    expect(image.caption).toBe("Legenda");
    expect(image.steps).toEqual([
      { id: "hotspot-1", number: 1, x: 20, y: 30, title: "Banner", description: "O banner da loja." },
      { id: "hotspot-2", number: 2, x: 75, y: 100, title: undefined, description: "Fora do limite vira 100." },
    ]);
    expect(parseSideImage({ alt: "sem url" })).toBeUndefined();
    expect(parseSideImage(undefined)).toBeUndefined();
  });

  it("o hero.json do projeto ja traz a imagem lateral com passos", () => {
    expect(landingContent.hero.sideImage?.steps.length).toBeGreaterThan(0);
  });

  it("declara o carrossel lateral no conteudo de producao", () => {
    expect(heroData.side_image.slide_duration_ms).toBe(6_000);
    expect(heroData.side_image.slides.length).toBeGreaterThan(0);
  });

  it("normaliza slides ilimitados e mantem o formato legado como um slide", () => {
    const carousel = parseSideImage({
      slide_duration_ms: 9_000,
      slides: [
        { url: "/primeiro.png", alt: "Primeiro", steps: [] },
        {
          url: "/segundo.png",
          alt: "Segundo",
          caption: "Segunda tela",
          steps: [{ x: 50, y: 50, description: "Centro" }],
        },
      ],
    })!;

    expect(carousel.slideDurationMs).toBe(9_000);
    expect(carousel.slides).toHaveLength(2);
    expect(carousel.slides[1]).toMatchObject({
      caption: "Segunda tela",
      steps: [{ number: 1, x: 50, y: 50, description: "Centro" }],
    });
    expect(image.slides).toHaveLength(1);
    expect(image.slides[0].media.url).toBe("/loja.png");
  });

  it("usa a duracao padrao quando o JSON nao a informa ou informa valor invalido", () => {
    expect(parseSideImage({ url: "/a.png", steps: [] })!.slideDurationMs).toBe(6_000);
    expect(parseSideImage({ url: "/a.png", steps: [], slide_duration_ms: -1 })!.slideDurationMs).toBe(6_000);
  });
});

describe("HeroSideImage", () => {
  const renderImage = () => render(<HeroSideImage image={image} />);

  it("le altura maxima e cantos do JSON (com limites)", () => {
    const custom = parseSideImage({ url: "/a.png", steps: [], max_height: 5000, radius: -3, fullscreen: false })!;
    expect(custom).toMatchObject({ maxHeight: 1200, radius: 0, fullscreen: false });
    expect(parseSideImage({ url: "/a.png", steps: [] })).toMatchObject({ maxHeight: undefined, radius: undefined, fullscreen: true });
  });

  it("mostra o controle de tela cheia", () => {
    renderImage();
    expect(screen.getByRole("button", { name: "Ver imagem em tela cheia" })).toBeTruthy();
  });

  it("posiciona cada passo em % da imagem", () => {
    renderImage();
    const first = screen.getByRole("button", { name: "Passo 1: Banner" }).parentElement!;
    expect(first.style.left).toBe("20%");
    expect(first.style.top).toBe("30%");
    const second = screen.getByRole("button", { name: "Passo 2" }).parentElement!;
    expect(second.style.left).toBe("75%");
    expect(second.style.top).toBe("100%");
  });

  it("passar o mouse mostra e tirar esconde; clicar fixa e clicar de novo fecha", () => {
    renderImage();
    const button = screen.getByRole("button", { name: "Passo 1: Banner" });
    const legend = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(legend.hidden).toBe(true);

    fireEvent.pointerEnter(button.parentElement!, { pointerType: "mouse" });
    expect(legend.hidden).toBe(false);
    fireEvent.pointerLeave(button.parentElement!, { pointerType: "mouse" });
    expect(legend.hidden).toBe(true);

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.pointerLeave(button.parentElement!, { pointerType: "mouse" });
    expect(legend.hidden).toBe(false);
    fireEvent.click(button);
    expect(legend.hidden).toBe(true);
  });

  it("so um passo aberto por vez; Esc e clique fora fecham", () => {
    renderImage();
    const one = screen.getByRole("button", { name: "Passo 1: Banner" });
    const two = screen.getByRole("button", { name: "Passo 2" });
    fireEvent.click(one);
    fireEvent.click(two);
    expect(one.getAttribute("aria-expanded")).toBe("false");
    expect(two.getAttribute("aria-expanded")).toBe("true");

    act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
    expect(two.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(one);
    act(() => { fireEvent.pointerDown(document.body); });
    expect(one.getAttribute("aria-expanded")).toBe("false");
  });

  it("mostra progresso, avanca automaticamente e permite selecionar cada slide", () => {
    vi.useFakeTimers();
    try {
      render(<HeroSideImage image={carouselImage} />);
      expect(screen.getByRole("button", { name: "Slide anterior" })).toBeTruthy();
      const next = screen.getByRole("button", { name: "Próximo slide" });
      expect(screen.getByLabelText("Slide 1 de 2")).toBeTruthy();
      expect(screen.queryByText("Explorar a plataforma")).toBeNull();
      expect(screen.getByAltText("Primeiro slide")).toBeTruthy();

      act(() => { vi.advanceTimersByTime(2_000); });
      expect(screen.getByAltText("Segundo slide")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Mostrar slide 1 de 2" }));
      expect(screen.getByAltText("Primeiro slide")).toBeTruthy();
      fireEvent.click(next);
      expect(screen.getByAltText("Segundo slide")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("pausa a rotacao durante hover ou hotspot selecionado", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<HeroSideImage image={carouselImage} />);
      const root = container.querySelector("[data-hero-side-image]")!;
      fireEvent.pointerEnter(root, { pointerType: "mouse" });
      act(() => { vi.advanceTimersByTime(4_000); });
      expect(screen.getByAltText("Primeiro slide")).toBeTruthy();

      fireEvent.pointerLeave(root, { pointerType: "mouse" });
      fireEvent.click(screen.getByRole("button", { name: "Passo 1" }));
      act(() => { vi.advanceTimersByTime(4_000); });
      expect(screen.getByAltText("Primeiro slide")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
      expect(screen.getByAltText("Segundo slide")).toBeTruthy();
      expect(document.querySelector('[role="note"]:not([hidden])')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("imagem lateral em todos os temas", () => {
  it.each(themeIds)("%s mostra a imagem lateral no hero", async (themeId) => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("max-width"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    });
    const Theme = (await loadLandingTheme(themeId)).default;
    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Theme content={landingContent} configuration={{ ...landingConfiguration, theme: themeId }} />
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );
    const side = container.querySelector("[data-hero-side-image]");
    expect(side).toBeTruthy();
    expect(side!.querySelectorAll("[data-hotspot]").length).toBe(landingContent.hero.sideImage!.steps.length);
    if (themeId === "theme4") {
      expect(container.querySelector("p[data-t4-hero-fade]")?.textContent)
        .toContain("O Emmidoctor aproxima clínicas");
    }
  }, 30_000);
});
