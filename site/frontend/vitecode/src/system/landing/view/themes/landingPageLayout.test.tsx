import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { landingConfiguration, landingContent } from "../../model/landingContent";
import { themeIds } from "../../model/landingTypes";
import { LandingPerformanceProvider } from "../../controller/performance/LandingPerformanceProvider";
import { loadLandingTheme } from "./themeRegistry";

describe("paginas avulsas seguem o tema", () => {
  it("todo tema exporta o involucro (Shell)", { timeout: 30_000 }, async () => {
    for (const themeId of themeIds) {
      expect(typeof (await loadLandingTheme(themeId)).Shell).toBe("function");
    }
  });

  // theme1 usa o PublicLayout (coberto em PublicLayout.performance.test.tsx).
  it.each(themeIds.filter((id) => id !== "theme1"))("%s exporta o involucro e mostra o conteudo da pagina com header e footer", { timeout: 30_000 }, async (themeId) => {
    const { Shell } = await loadLandingTheme(themeId);

    const { container } = render(
      <MemoryRouter>
        <LandingPerformanceProvider motion={landingConfiguration.motion}>
          <Shell content={landingContent} configuration={{ ...landingConfiguration, theme: themeId }} page>
            <h1>Central de ajuda</h1>
          </Shell>
        </LandingPerformanceProvider>
      </MemoryRouter>,
    );

    expect(container.querySelector("h1")?.textContent).toBe("Central de ajuda");
    expect(container.querySelector("header")).toBeTruthy();
    expect(container.querySelector("footer")).toBeTruthy();
    const root = container.querySelector(`[data-landing-theme="${themeId}"]`);
    expect(root?.getAttribute("data-landing-page")).toBe("true");
    // Nenhuma secao da landing vaza para a pagina.
    expect(container.querySelector("[data-section-id]")).toBeNull();
  });
});
