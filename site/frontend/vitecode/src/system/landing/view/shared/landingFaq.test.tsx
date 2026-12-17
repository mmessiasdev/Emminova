import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseFaqItems } from "../../model/landingContent";
import { faqStructuredData, LandingFaq } from "./LandingFaq";

const items = parseFaqItems([
  { question: "Primeira?", answer: "Resposta um." },
  { question: "Segunda?", answer: "Resposta dois." },
  { question: "", answer: "sem pergunta" },
  { question: "Sem resposta" },
  "invalido",
]);

describe("faq", () => {
  it("ignora itens sem pergunta ou resposta", () => {
    expect(items.map((item) => item.title)).toEqual(["Primeira?", "Segunda?"]);
    expect(parseFaqItems(undefined)).toEqual([]);
  });

  it("abre a primeira por padrao e mantem uma aberta por vez", () => {
    render(<LandingFaq items={items} classes={{}} />);
    const [first, second] = screen.getAllByRole("button");
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(second.getAttribute("aria-expanded")).toBe("false");
    // A resposta e uma regiao rotulada pela pergunta.
    expect(screen.getByRole("region", { name: "Primeira?" }).textContent).toContain("Resposta um.");

    fireEvent.click(second);
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(second.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(second);
    expect(second.getAttribute("aria-expanded")).toBe("false");
  });

  it("no modo multiplo deixa varias abertas", () => {
    render(<LandingFaq items={items} classes={{}} multiple defaultOpen={-1} />);
    const buttons = screen.getAllByRole("button");
    buttons.forEach((button) => expect(button.getAttribute("aria-expanded")).toBe("false"));
    buttons.forEach((button) => fireEvent.click(button));
    buttons.forEach((button) => expect(button.getAttribute("aria-expanded")).toBe("true"));
  });

  it("gera FAQPage (schema.org) sem permitir fechar a tag script", () => {
    const data = faqStructuredData([{ id: "x", title: "</script><b>?", description: "ok" }]);
    expect(data).not.toContain("</script>");
    const parsed = JSON.parse(data);
    expect(parsed["@type"]).toBe("FAQPage");
    expect(parsed.mainEntity[0].name).toBe("</script><b>?");
  });
});
