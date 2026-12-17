import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { landingConfiguration } from "../../model/landingContent";
import { parseLandingConfiguration } from "../../model/landingContent";
import { LandingPerformanceProvider } from "../../controller/performance/LandingPerformanceProvider";
import { anchorCandidates, findSection, LANDING_PATH } from "./landingPath";
import { LandingAction } from "./LandingAction";

const addSection = (id: string) => {
  const element = document.createElement("section");
  element.id = id;
  element.scrollIntoView = vi.fn();
  document.body.appendChild(element);
  return element;
};

function Where() {
  const location = useLocation();
  return <output data-testid="where">{location.pathname}|{JSON.stringify(location.state)}</output>;
}

const renderLink = (target: string, at = "/qualquer") => render(
  <MemoryRouter initialEntries={[at]}>
    <LandingPerformanceProvider motion={landingConfiguration.motion}>
      <Routes>
        <Route path="*" element={<><LandingAction action={{ label: "Ir", target, kind: "scroll" }} /><Where /></>} />
      </Routes>
    </LandingPerformanceProvider>
  </MemoryRouter>,
);

describe("ancoras da landing", () => {
  afterEach(() => { document.querySelectorAll("section").forEach((element) => element.remove()); });

  it("apelidos do theme1 encontram a secao dos outros temas e vice-versa", () => {
    expect(anchorCandidates("#como-funciona")).toContain("howItWorks");
    expect(anchorCandidates("benefits")).toContain("produto");
    const how = addSection("howItWorks");
    expect(findSection("#como-funciona")).toBe(how);
    const produto = addSection("produto");
    expect(findSection("benefits")).toBe(produto);
    expect(findSection("nao-existe")).toBeNull();
  });

  it("rola na propria pagina quando a secao existe nela (qualquer rota)", () => {
    const how = addSection("howItWorks");
    renderLink("#como-funciona", "/");
    fireEvent.click(screen.getByRole("link", { name: "Ir" }));
    expect(how.scrollIntoView).toHaveBeenCalled();
    expect(screen.getByTestId("where").textContent).toBe("/|null");
  });

  it("sem a secao na pagina, abre a landing pedindo a rolagem", () => {
    renderLink("#como-funciona", "/help");
    fireEvent.click(screen.getByRole("link", { name: "Ir" }));
    expect(screen.getByTestId("where").textContent).toBe(`${LANDING_PATH}|{"scrollTo":"como-funciona"}`);
  });

  it("rota da landing vem do landing.json (path) e precisa comecar com /", () => {
    expect(parseLandingConfiguration({ path: "/" }).path).toBe("/");
    expect(parseLandingConfiguration({ path: "landing" }).path).toBe("/landing");
    expect(parseLandingConfiguration({}).path).toBe("/landing");
  });
});
