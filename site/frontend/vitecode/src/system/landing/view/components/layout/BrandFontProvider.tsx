import { useEffect, type ReactNode } from "react";
import { branding } from "@values/config/branding";
import { installBrandFonts, type BrandFonts } from "@landing/controller/fonts/brandFonts";

export function BrandFontProvider({ children }: { children: ReactNode }) {
  // `fonts` e opcional no branding.ts (sem ele valem as fontes padrao do projeto).
  useEffect(() => installBrandFonts((branding as { fonts?: BrandFonts }).fonts, document), []);
  return <>{children}</>;
}
