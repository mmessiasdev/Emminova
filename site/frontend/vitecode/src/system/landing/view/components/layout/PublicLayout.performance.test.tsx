import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LandingPerformanceProvider } from "../../../controller/performance/LandingPerformanceProvider";
import { PublicLayout } from "./PublicLayout";

vi.hoisted(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: false, media: query, onchange: null,
      addEventListener: () => undefined, removeEventListener: () => undefined,
      addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => true,
    }),
  });
});

vi.mock("../landing/Header", () => ({ Header: () => <header>Header</header> }));
vi.mock("../landing/Footer", () => ({ Footer: () => <footer>Footer</footer> }));
vi.mock("../ui/molecules", () => ({ Molecules: () => <canvas data-testid="molecules" /> }));

describe("PublicLayout mobile performance", () => {
  it("keeps content and navigation but does not mount the animated canvas", () => {
    const listeners: Array<() => void> = [];
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query === "(max-width: 767px)", media: query, onchange: null,
        addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
        removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      })),
    });

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={{ enabled: true, intensity: "high" }}>
          <PublicLayout><p>Conteúdo principal</p></PublicLayout>
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    expect(container.querySelector("header")).toBeTruthy();
    expect(container.querySelector("footer")).toBeTruthy();
    expect(container).toHaveTextContent("Conteúdo principal");
    expect(container.querySelector("canvas")).toBeNull();
    expect(window.matchMedia).toHaveBeenCalledTimes(2);
    expect(listeners).toHaveLength(2);
  });
});

