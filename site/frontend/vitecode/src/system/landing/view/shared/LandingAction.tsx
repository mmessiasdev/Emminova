import type { LandingAction as LandingActionData } from "@landing/model/landingTypes";
import type { MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { interpolateLandingText } from "./interpolateLandingText";
import { useLandingPerformance } from "../../controller/performance/LandingPerformanceProvider";
import { goToSection, isExternalLandingHref, LANDING_PATH } from "./landingPath";

interface LandingActionProps {
  action?: LandingActionData;
  className?: string;
  onNavigate?: () => void;
}

export function LandingAction({ action, className, onNavigate }: LandingActionProps) {
  const navigate = useNavigate();
  const { scrollBehavior } = useLandingPerformance();
  if (!action?.label?.trim() || !action.target?.trim()) return null;

  const label = interpolateLandingText(action.label);
  const target = interpolateLandingText(action.target);
  const external = isExternalLandingHref(target);
  if (action.kind === "navigate") {
    if (external) {
      return (
        <a href={target} className={className} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>
          {label}
        </a>
      );
    }
    return <Link to={target} className={className} onClick={onNavigate}>{label}</Link>;
  }

  if (action.kind === "scroll") {
    const sectionId = target.includes("#") ? target.split("#").pop() ?? "" : target;
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      // Rola se a secao esta nesta pagina (id ou apelido); senao abre a landing nela.
      goToSection(sectionId, navigate, scrollBehavior);
      onNavigate?.();
    };
    return <a href={`${LANDING_PATH}#${sectionId}`} className={className} onClick={handleClick}>{label}</a>;
  }

  return (
    <a
      href={target}
      className={className}
      onClick={onNavigate}
      {...(action.blank || external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label}
    </a>
  );
}
