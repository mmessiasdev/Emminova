import { ReactNode, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@landing/view/components/ui/toaster';
import { ThemeProvider } from 'next-themes';
import { branding } from '@/values/config/branding';
import { LandingLinkNavigation } from './LandingLinkNavigation';
import { LandingSegmentGuard } from './LandingSegmentGuard';
import { legacyRoutes } from './legacyRoutes';

// Landing Pages
import Index from '@landing/view/pages/Index';
import PublicHelpCenter from '@landing/view/pages/PublicHelpCenter';
import PrivacyPage from '@landing/view/pages/PrivacyPage';
import TermsPage from '@landing/view/pages/TermsPage';

// Páginas próprias do site
import ContactPage from './pages/ContactPage';
import ProductPage from './pages/ProductPage';
import ProductsPage from './pages/ProductsPage';
import { PageSeo } from './seo/PageSeo';


const queryClient = new QueryClient();

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Troca o começo do endereço e mantém o resto (slug do produto, busca e âncora). */
function LegacyRedirect({ from, to }: { from: string; to: string }) {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${to}${pathname.slice(from.length)}${search}${hash}`} replace />;
}

const hexToHslToken = (hex: string): string => {
  const normalized = hex.replace('#', '').trim();
  const shortHex = normalized.length === 3
    ? normalized.split('').map((char) => `${char}${char}`).join('')
    : normalized;

  const r = parseInt(shortHex.substring(0, 2), 16) / 255;
  const g = parseInt(shortHex.substring(2, 4), 16) / 255;
  const b = parseInt(shortHex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};


const toCssHslToken = (value: string): string => {
  const normalized = value.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(normalized)) {
    return hexToHslToken(normalized);
  }
  if (/^hsl\(/i.test(normalized)) {
    return normalized.replace(/^hsl\(\s*/i, '').replace(/\)\s*$/i, '').trim();
  }
  return normalized;
};


function BrandingCssVariables() {
  useEffect(() => {
    const root = document.documentElement;
    const gradientPalette = branding.colors.gradients;

    const applyThemeVariables = () => {
      const activePalette = root.classList.contains('dark')
        ? branding.colors.dark
        : branding.colors.light;

      Object.entries(activePalette).forEach(([token, value]) => {
        root.style.setProperty(`--${token}`, toCssHslToken(value));
      });

      if (gradientPalette?.primary) {
        root.style.setProperty('--gradient-primary', gradientPalette.primary);
      }

      if (gradientPalette?.glow) {
        root.style.setProperty('--shadow-glow', gradientPalette.glow);
      }
    };

    applyThemeVariables();

    const observer = new MutationObserver(applyThemeVariables);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  return null;
}






function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme={branding.defaultTheme} enableSystem={false}>
        {/* <AuthProvider> */}
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <BrandingCssVariables />

          <ScrollToTop />
          <LandingSegmentGuard>
          <PageSeo />
          <LandingLinkNavigation>
          <Routes>
            {/* Landing/Public Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/contact/demo" element={<Navigate to="/contact" replace />} />
            <Route path="/contato" element={<Navigate to="/contact" replace />} />
            <Route path="/contato/demo" element={<Navigate to="/contact" replace />} />
            <Route path="/help" element={<PublicHelpCenter />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductPage />} />
            {/* Landings de cada serviço: mesma página, com os JSON do segmento */}
            {Object.values(branding.url_landing_types).map(({ route }) => (
              <Route key={route} path={route} element={<Index />} />
            ))}
            {/* Endereços antigos, em português (o :slug só existe em /produtos) */}
            {Object.entries(legacyRoutes).map(([from, to]) => (
              <Route key={from} path={`${from}/*`} element={<LegacyRedirect from={from} to={to} />} />
            ))}
            {/* <Route path="/docs/:id" element={<PublicProjectPage />} /> */}

          
            <Route path="/auth" element={<Navigate to="/login" replace />} />

         

            <Route path="*" element={<Index />} />
          </Routes>
          </LandingLinkNavigation>
          </LandingSegmentGuard>
          <Toaster />
        </BrowserRouter>
        {/* </AuthProvider> */}
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;