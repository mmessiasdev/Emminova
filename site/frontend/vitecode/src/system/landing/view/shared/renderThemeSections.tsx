import { Fragment, type ReactNode } from "react";
import type { SectionId } from "@landing/model/landingTypes";

export function renderThemeSections(
  order: SectionId[],
  enabled: Record<SectionId, boolean>,
  renderers: Partial<Record<SectionId, () => ReactNode>>,
): ReactNode {
  const normalized: SectionId[] = order.includes("hero") ? [...order] : ["hero", ...order];
  const seen = new Set<SectionId>();
  return normalized.map((id) => {
    if (seen.has(id)) return null;
    seen.add(id);
    const render = renderers[id];
    if (!render || (id !== "hero" && !enabled[id])) return null;
    return <Fragment key={id}>{render()}</Fragment>;
  });
}
