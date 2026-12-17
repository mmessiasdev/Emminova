import { afterEach, describe, expect, it } from "vitest";

import { fontStack, installBrandFonts } from "./brandFonts";

const fonts = {
  body: { family: "Inter", source: "https://fonts.example/inter.css" },
  display: { family: "Fraunces", source: "https://fonts.example/fraunces.css" },
};

afterEach(() => {
  document.head.querySelectorAll("link[data-landing-font]").forEach((node) => node.remove());
  document.documentElement.style.removeProperty("--font-body");
  document.documentElement.style.removeProperty("--font-display");
});

describe("brand fonts", () => {
  it("sem fonts no branding (ou sem body/display) nao quebra e nao mexe nas variaveis", () => {
    expect(() => installBrandFonts(undefined, document)()).not.toThrow();
    expect(() => installBrandFonts({}, document)()).not.toThrow();
    expect(document.documentElement.style.getPropertyValue("--font-body")).toBe("");

    const cleanup = installBrandFonts({ display: { family: "Fraunces" } }, document);
    expect(document.documentElement.style.getPropertyValue("--font-body")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--font-display")).toContain("Fraunces");
    cleanup();
  });

  it("installs separate body and display variables before remote fonts load", () => {
    const cleanup = installBrandFonts(fonts, document);

    expect(document.documentElement.style.getPropertyValue("--font-body")).toContain("Inter");
    expect(document.documentElement.style.getPropertyValue("--font-display")).toContain("Fraunces");
    expect(document.head.querySelectorAll("link[data-landing-font]")).toHaveLength(2);
    cleanup();
  });

  it("deduplicates equal sources and keeps them until the last owner unmounts", () => {
    const sameSource = {
      body: { family: "Inter", source: "https://fonts.example/shared.css" },
      display: { family: "Fraunces", source: "https://fonts.example/shared.css" },
    };
    const cleanupFirst = installBrandFonts(sameSource, document);
    const cleanupSecond = installBrandFonts(sameSource, document);

    expect(document.head.querySelectorAll("link[data-landing-font]")).toHaveLength(1);
    cleanupFirst();
    expect(document.head.querySelectorAll("link[data-landing-font]")).toHaveLength(1);
    cleanupSecond();
    expect(document.head.querySelectorAll("link[data-landing-font]")).toHaveLength(0);
  });

  it("uses local fallbacks without creating a remote link", () => {
    const cleanup = installBrandFonts({ body: { family: "Arial" }, display: { family: "Georgia" } }, document);

    expect(fontStack({ family: "Arial" })).toBe('"Arial", system-ui, sans-serif');
    expect(document.head.querySelectorAll("link[data-landing-font]")).toHaveLength(0);
    cleanup();
  });
});
