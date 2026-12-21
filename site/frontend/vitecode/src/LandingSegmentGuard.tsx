import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { currentLandingSegment, loadedLandingSegment } from '@values/landing/landingData';

/**
 * Os JSON da landing são escolhidos quando a página abre, pela rota. Ao navegar para outra
 * landing (ex.: de "/" para "/erp-consulting"), a página recarrega com os dados dela.
 */
export function LandingSegmentGuard({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const mismatch = currentLandingSegment() !== loadedLandingSegment;

  useEffect(() => {
    if (mismatch) window.location.reload();
  }, [pathname, mismatch]);

  return mismatch ? null : <>{children}</>;
}
