import type { ComponentType, ReactNode, RefObject } from "react";
import type { LandingConfiguration, LandingContent, ThemeId } from "../../model/landingTypes";

/**
 * Contrato universal de um tema carregável da landing.
 * O boundary já fornece a política; componentes que iniciam animação devem
 * consultar `useLandingPerformance()` e respeitar `motionAllowed`.
 */
export interface LandingThemeProps {
  content: LandingContent;
  configuration: LandingConfiguration;
}

/**
 * Invólucro do tema (fundo, header e footer) em volta de um conteúdo qualquer.
 * Usado pela landing e, com `page`, pelas páginas avulsas (/help, /contact...),
 * para que todas sigam o tema configurado no landing.json.
 */
export interface LandingShellProps extends LandingThemeProps {
  children: ReactNode;
  /** Página avulsa: sem animações de rolagem da landing e com espaço para o header fixo. */
  page?: boolean;
  rootRef?: RefObject<HTMLDivElement | null>;
}

export interface LandingThemeModule {
  default: ComponentType<LandingThemeProps>;
  themeId: ThemeId;
  Shell: ComponentType<LandingShellProps>;
}
