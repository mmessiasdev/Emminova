/** Esquemas decorativos do hero disponíveis no theme3 da landing. */
export type LandingSchematicVariant = "fiber" | "energy" | "water" | "prefecture";

export const defaultLandingSchematicVariant: LandingSchematicVariant = "fiber";

/** Landing de um segmento, servida em um domínio (`url`) ou rota (`route`) próprios. */
export type LandingSegmentConfig = {
  url: string; // vazio: só pela rota
  path: string; // pasta dos JSON em src/values, ex.: "data/energy"
  route?: string;
  princialRoute?: string;
  loginRoute?: string;
  primaryButtomHeader?: string;
  schematic?: LandingSchematicVariant;
};

export const branding = {
  name: "Emminova",
  defaultTheme: "light",
  moleculesColor: "#70D9F7",
  logo: "/logo.png",
  loginRoute: "/login",
  primaryButtomHeader: "", // Rota de cadastro; vazio usa o padrão "/signup"
  // Landings por rota, além da principal ("/", em src/values/data). Cada pasta tem só os JSON
  // que mudam; os demais vêm de src/values/data. O SEO de cada rota fica no seo.json.
  url_landing_types: {
    software: { url: "", path: "data/software", route: "/custom-software" },
    erp: { url: "", path: "data/erp", route: "/erp-consulting" },
    ciberseguranca: { url: "", path: "data/ciberseguranca", route: "/cybersecurity-consulting" },
    ti: { url: "", path: "data/ti", route: "/it-consulting" },
  } as Record<string, LandingSegmentConfig>,
  appStoreUrl: "",
  playStoreUrl: "https://play.google.com/apps/testing/com.emminova.EmmiChat",
  colors: {
    // Light Mode (from :root in index.css)
    light: {
      background: "210 20% 98%",
      foreground: "222 47% 11%",
      primary: "#7DA8FF", // Bright Blue
      secondary: "#dee9fd",
      accent: "210 20% 90%",
      muted: "210 20% 94%",
      destructive: "0 84% 60%",
      success: "142 71% 45%",
      warning: "38 92% 50%",
      border: "214 32% 91%",
    },
    // Dark Mode (from .dark in index.css)
    dark: {
      background: "#000000",
      foreground: "0 0% 100%",
      primary: "#7DA8FF", // Bright Blue in dark mode as per index.css
      secondary: "#141b2b", // Fundo de cards: precisa ser escuro, o texto por cima é claro
      accent: "216 100% 50%", // Electric Blue
      muted: "0 0% 8%",
      border: "218 22% 26%",
    },
    // Custom gradients and special colors
    gradients: {
      primary: "linear-gradient(135deg, #3b82f6 0%, #2dd4bf 100%)",
      glow: "0 0 20px rgba(59, 130, 246, 0.2)",
    }
  },
  contact: {
    email: "emminovacorporate@gmail.com",
    whatsapp: "+55 77 9105-7040",
    whatsappLink: "https://wa.me/557791057040",
  }
};
