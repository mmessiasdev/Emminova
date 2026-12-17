import { describe, expect, it } from "vitest";
import { branding } from "@values/config/branding";
import { contrastRatio, parseColor, readableOn } from "./landingPresentation";

describe("texto legivel sobre a cor primaria", () => {
  it("le hex, rgb e hsl (inclusive canais HSL do branding)", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255]);
    expect(parseColor("#FF7700")).toEqual([255, 119, 0]);
    expect(parseColor("rgb(10, 20, 30)")).toEqual([10, 20, 30]);
    expect(parseColor("hsl(0 0% 0%)")).toEqual([0, 0, 0]);
    expect(parseColor("0 0% 100%")).toEqual([255, 255, 255]);
    expect(parseColor("var(--x)")).toBeNull();
  });

  it("azul claro (ex.: #38BDF8) recebe texto escuro; azul escuro recebe texto claro", () => {
    expect(readableOn("#38BDF8", ["#1b1b1b", "#ffffff"])).toBe("#1b1b1b");
    expect(readableOn("#0026ff", ["#1b1b1b", "#ffffff"])).toBe("#ffffff");
  });

  it("sem cor do branding com contraste suficiente, usa preto ou branco puro", () => {
    const chosen = readableOn("#808080", ["#7a7a7a", "#888888"]);
    expect([branding.colors.light.foreground, branding.colors.light.background]).toContain(chosen);
    expect(contrastRatio(parseColor("#808080")!, parseColor(chosen)!)).toBeGreaterThan(3);
  });
});
