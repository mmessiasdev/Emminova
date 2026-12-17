import { branding } from "@values/config/branding";
import type { LandingAction, LandingConfiguration, LandingContent, LandingSection, SectionId } from "../../model/landingTypes";

const itemRequiredSections = new Set<SectionId>([
  "socialProof",
  "howItWorks",
  "benefits",
  "testimonials",
  "faq",
  "showcase",
  "techFeatures",
]);

/** Secao habilitada so aparece com conteudo real (ver themes/README.md). */
export function hasRenderableContent(section: LandingSection) {
  if (section.id === "hero") return true;
  if (section.enabled === false) return false;
  if (section.id === "solutionVideo") return Boolean(section.media.primary?.url.trim());
  // Download: com link de loja de apps ou com botoes proprios (download.json).
  if (section.id === "download") {
    return Boolean(branding.appStoreUrl?.trim() || branding.playStoreUrl?.trim() || sectionActions(section).length);
  }
  if (section.id === "pricing") return Boolean(section.metadata?.plan);
  if (itemRequiredSections.has(section.id)) return section.items.length > 0;
  return true;
}

/** Ordem final das secoes: sem repetidas, habilitadas e com conteudo. */
export function visibleSectionIds(content: LandingContent, configuration: LandingConfiguration): SectionId[] {
  return configuration.sections.order.filter((id, index, all) => (
    all.indexOf(id) === index
    && configuration.sections.enabled[id]
    && hasRenderableContent(content[id])
  ));
}

export const sectionActions = (section: LandingSection) =>
  Object.values(section.actions).filter(Boolean) as LandingAction[];
