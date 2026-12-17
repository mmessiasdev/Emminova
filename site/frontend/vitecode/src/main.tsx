import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./landing-overrides.css";
import { initSmoothScroll } from "@landing/controller/lib/lenis.ts";

// Enable Lenis smooth scroll + ScrollTrigger proxy once.
initSmoothScroll();

createRoot(document.getElementById("root")!).render(<App />);
