import { useEffect, type RefObject } from "react";

/**
 * Movimento do theme3 que nao e das fibras:
 * - blocos `data-t3-reveal` entram em cascata quando aparecem na tela;
 * - `data-t3-progress` mostra quanto da pagina ja foi lido (escala horizontal).
 * Sem movimento tudo nasce visivel e a barra de progresso nao e atualizada.
 */
export function useTheme3Motion(rootRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reveals = Array.from(root.querySelectorAll<HTMLElement>("[data-t3-reveal]"));

    if (!enabled || typeof IntersectionObserver !== "function") {
      reveals.forEach((element) => { element.dataset.visible = "true"; });
      return undefined;
    }

    const timers: number[] = [];
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, order) => {
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          timers.push(window.setTimeout(() => { element.dataset.visible = "true"; }, order * 70));
        });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    reveals.forEach((element) => observer.observe(element));

    const progress = root.querySelector<HTMLElement>("[data-t3-progress]");
    let frame = 0;
    const paintProgress = () => {
      frame = 0;
      if (!progress) return;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      progress.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max)).toFixed(3)})`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paintProgress); };
    window.addEventListener("scroll", onScroll, { passive: true });
    paintProgress();

    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [rootRef, enabled]);
}
