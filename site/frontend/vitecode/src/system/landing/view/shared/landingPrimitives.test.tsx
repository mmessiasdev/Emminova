import { branding } from "@values/config/branding";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { LandingAction as LandingActionData } from "@landing/model/landingTypes";
import { LandingAction } from "./LandingAction";
import { LandingIcon } from "./LandingIcon";
import { LandingMedia } from "./LandingMedia";
import { interpolateLandingText } from "./interpolateLandingText";
import { renderThemeSections } from "./renderThemeSections";
import { LandingPerformanceProvider } from "../../controller/performance/LandingPerformanceProvider";

const withPerformance = (children: React.ReactNode) => (
  <LandingPerformanceProvider motion={{ enabled: true, intensity: "medium" }}>
    {children}
  </LandingPerformanceProvider>
);

describe("landing text interpolation", () => {
  it("replaces branding and caller variables without changing unknown tokens", () => {
    expect(interpolateLandingText("{brandingName} · {branding.contact.email} · {totalSteps} · {unknown}", { totalSteps: 4 }))
      .toBe(`${branding.name} · ${branding.contact.email} · 4 · {unknown}`);
  });
});

describe("LandingAction", () => {
  it("renders internal navigation and safe blank external links", () => {
    const internal: LandingActionData = { label: "Entrar", target: "/login", kind: "navigate" };
    const external: LandingActionData = { label: "Contato", target: "https://example.com", kind: "href", blank: true };

    render(
      <MemoryRouter>
        {withPerformance(<>
        <LandingAction action={internal} />
        <LandingAction action={external} />
        </>)}
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Contato" })).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("abre links absolutos de outro dominio em nova aba", () => {
    const external: LandingActionData = {
      label: "Criar conta",
      target: "https://emmiplay.emminova.com/signup",
      kind: "navigate",
    };

    render(
      <MemoryRouter>
        {withPerformance(<LandingAction action={external} />)}
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: "Criar conta" });
    expect(link).toHaveAttribute("href", external.target);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("omits actions without both label and target", () => {
    const invalid = { label: "", target: "/login", kind: "navigate" } as LandingActionData;
    const { container } = render(
      <MemoryRouter>
        {withPerformance(<LandingAction action={invalid} />)}
      </MemoryRouter>,
    );
    expect(container.querySelector("a")).toBeNull();
  });

  it("scrolls instantly when the central policy detects mobile", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query === "(max-width: 767px)", media: query, onchange: null,
        addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      })),
    });
    const scrollIntoView = vi.fn();
    const target = document.createElement("section");
    target.id = "beneficios";
    target.scrollIntoView = scrollIntoView;
    document.body.appendChild(target);

    render(
      <MemoryRouter initialEntries={["/landing"]}>
        {withPerformance(<LandingAction action={{ label: "Benefícios", target: "#beneficios", kind: "scroll" }} />)}
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Benefícios" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto" });
    target.remove();
  });
});

describe("LandingMedia", () => {
  it("loads ordinary images lazily and priority images eagerly", () => {
    const media = { url: "/screen.png", type: "image" as const, alt: "Tela do produto" };
    const { rerender } = render(<LandingMedia media={media} />);
    expect(screen.getByRole("img", { name: "Tela do produto" })).toHaveAttribute("loading", "lazy");

    rerender(<LandingMedia media={media} priority />);
    expect(screen.getByRole("img", { name: "Tela do produto" })).toHaveAttribute("loading", "eager");
  });

  it("renders nothing for an empty URL", () => {
    const { container } = render(<LandingMedia media={{ url: "", type: "image", alt: "" }} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("LandingIcon", () => {
  it("uses a neutral accessible fallback for an unknown icon", () => {
    render(<LandingIcon name="DoesNotExist" label="Recurso" />);
    expect(screen.getByRole("img", { name: "Recurso" })).toBeInTheDocument();
  });
});

describe("renderThemeSections", () => {
  it("renders enabled sections once in order and restores the hero", () => {
    const { container } = render(
      <>{renderThemeSections(
        ["benefits", "benefits"],
        { hero: false, benefits: true } as never,
        {
          hero: () => <section>Hero</section>,
          benefits: () => <section>Benefits</section>,
        },
      )}</>,
    );

    expect(Array.from(container.querySelectorAll("section"), (node) => node.textContent)).toEqual(["Hero", "Benefits"]);
  });
});
