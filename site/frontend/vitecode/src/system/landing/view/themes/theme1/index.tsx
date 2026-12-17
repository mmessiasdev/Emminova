import { lazy, Suspense } from "react";
import { HeroSection } from "../../components/landing/HeroSection";
import { BenefitsSection } from "../../components/landing/BenefitsSection";
import { PublicLayout } from "../../components/layout/PublicLayout";
import type { LandingShellProps, LandingThemeProps } from "../themeContract";
import { visibleSectionIds } from "../../shared/sectionVisibility";

const HowItWorks = lazy(() => import("../../components/landing/HowItWorks").then((module) => ({ default: module.HowItWorks })));
const CTASection = lazy(() => import("../../components/landing/CTASection").then((module) => ({ default: module.CTASection })));
const TestimonialsSection = lazy(() => import("../../components/landing/TestimonialsSection").then((module) => ({ default: module.TestimonialsSection })));
const AboutUsSection = lazy(() => import("../../components/landing/AboutUsSection").then((module) => ({ default: module.AboutUsSection })));
const DownloadSection = lazy(() => import("../../components/landing/DownloadSection").then((module) => ({ default: module.DownloadSection })));
const ProductsCarousel = lazy(() => import("../../components/landing/ProductsCarousel").then((module) => ({ default: module.ProductsCarousel })));
const FaqSection = lazy(() => import("../../components/landing/FaqSection").then((module) => ({ default: module.FaqSection })));
const ImageShowcase = lazy(() => import("../../components/landing/ImageShowcase").then((module) => ({ default: module.ImageShowcase })));
const TechFeatures = lazy(() => import("../../components/landing/TechFeatures").then((module) => ({ default: module.TechFeatures })));
const PricingTiers = lazy(() => import("../../components/landing/PricingTiers").then((module) => ({ default: module.PricingTiers })));
const SolutionVideoSection = lazy(() => import("../../components/landing/SolutionVideoSection").then((module) => ({ default: module.SolutionVideoSection })));

export const themeId = "theme1";

export default function Theme1({ content, configuration }: LandingThemeProps) {
  // theme1 tem ordem fixa; o landing.json decide quais secoes aparecem.
  const visible = new Set(visibleSectionIds(content, configuration));
  return (
    <div data-landing-theme="theme1" style={{ display: "contents" }}>
      <PublicLayout hideHeaderOnTop>
        <HeroSection sideImage={content.hero.sideImage} />
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
          {visible.has("solutionVideo") && <SolutionVideoSection />}
          {visible.has("products") && <ProductsCarousel />}
          {visible.has("showcase") && <ImageShowcase />}
          {visible.has("howItWorks") && <HowItWorks />}
          {visible.has("techFeatures") && <TechFeatures />}
          {visible.has("download") && <DownloadSection />}
          {visible.has("benefits") && <BenefitsSection />}
          {visible.has("testimonials") && <TestimonialsSection />}
          {visible.has("pricing") && <section id="pricing"><PricingTiers /></section>}
          {visible.has("aboutUs") && <AboutUsSection />}
          {visible.has("faq") && <FaqSection section={content.faq} />}
          {visible.has("cta") && <CTASection />}
        </Suspense>
      </PublicLayout>
    </div>
  );
}

/** Páginas avulsas no theme1: o layout público original (header/footer Tailwind). */
export function Shell({ children }: LandingShellProps) {
  return <PublicLayout>{children}</PublicLayout>;
}
