import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import {
  landingMotionScale,
  type LandingMotionIntensity,
} from "../../../controller/performance/landingPerformance";

/**
 * Animacoes de rolagem do theme6 (referencia visual: meshpay.com).
 *
 * - "stack": painel dividido fixo; a rolagem escolhe o passo (linha destacada na
 *   esquerda, midia e texto trocando no painel escuro da direita);
 * - lista de beneficios: o titulo que passa pelo centro da tela ganha o degrade;
 * - video: o fundo cresce enquanto o bloco entra (como o "experience" da referencia);
 * - orbita: icones sobem em velocidades diferentes sobre os arcos pontilhados;
 * - titulos sobem por linha; entradas em cascata.
 *
 * Marcacao por `data-t6-*`. Sem `enabled` nada e criado e o conteudo fica no estado final.
 */
export function useTheme6Motion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  intensity: LandingMotionIntensity,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    gsap.registerPlugin(ScrollTrigger, SplitText);
    const amp = landingMotionScale[intensity] || 1;
    const all = <T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = root) =>
      Array.from(scope.querySelectorAll<T>(selector));
    const one = <T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = root) =>
      scope.querySelector<T>(selector);
    const cleanups: (() => void)[] = [];
    const setActive = (elements: HTMLElement[], active: number) =>
      elements.forEach((element, index) => { element.dataset.active = String(index === active); });

    const context = gsap.context(() => {
      // ---------------------------------------------------------------- stack (passos)
      const stack = one("[data-t6-stack]");
      if (stack) {
        const rows = all("[data-t6-stack-row]", stack);
        const panels = all("[data-t6-stack-panel]", stack);
        const dots = all("[data-t6-rail-dot]", stack);
        const setReached = (active: number) =>
          dots.forEach((dot, index) => { dot.dataset.reached = String(index <= active); dot.dataset.active = String(index === active); });
        stack.dataset.ready = "true";
        setActive(rows, 0);
        setActive(panels, 0);
        setReached(0);
        const trigger = ScrollTrigger.create({
          trigger: stack,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            const active = Math.min(rows.length - 1, Math.floor(Math.min(0.9999, self.progress) * rows.length));
            setActive(rows, active);
            setActive(panels, active);
            setReached(active);
            stack.style.setProperty("--t6-progress", self.progress.toFixed(4));
          },
        });
        rows.forEach((row, index) => {
          const onClick = () => {
            const span = trigger.end - trigger.start;
            window.scrollTo({ top: trigger.start + (span * (index + 0.5)) / rows.length, behavior: "smooth" });
          };
          row.addEventListener("click", onClick);
          cleanups.push(() => row.removeEventListener("click", onClick));
        });
      }

      // ---------------------------------------------------------------- beneficios: destaque no centro
      // O destaque so troca quando o item cruza o centro da tela e fica ali por um
      // instante; rolagens rapidas passando por varios itens nao fazem piscar.
      const lines = all("[data-t6-benefit]");
      if (lines.length) {
        let pending = 0;
        let timer: number | undefined;
        const commit = (index: number) => {
          pending = index;
          window.clearTimeout(timer);
          timer = window.setTimeout(() => setActive(lines, pending), 140);
        };
        cleanups.push(() => window.clearTimeout(timer));
        setActive(lines, 0);
        lines.forEach((line, index) => {
          ScrollTrigger.create({
            trigger: line,
            start: "top 50%",
            end: "bottom 50%",
            onToggle: (self) => { if (self.isActive) commit(index); },
          });
        });
      }

      // ---------------------------------------------------------------- video: fundo que cresce
      all("[data-t6-grow]").forEach((element) => {
        gsap.fromTo(element, { scale: 0.55, opacity: 0.4 }, {
          scale: 1 + 0.6 * amp, opacity: 1, ease: "none",
          scrollTrigger: { trigger: element.parentElement ?? element, start: "top 90%", end: "center 40%", scrub: true },
        });
      });

      // ---------------------------------------------------------------- orbita
      all("[data-t6-orbit-item]").forEach((element) => {
        const depth = Number(element.dataset.depth || 1);
        gsap.fromTo(element, { yPercent: 30 * depth * amp }, {
          yPercent: -30 * depth * amp, ease: "none",
          scrollTrigger: { trigger: element.closest("section") ?? element, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      // ---------------------------------------------------------------- titulos e entradas
      all("[data-t6-heading]").forEach((element) => {
        const split = SplitText.create(element, { type: "lines", mask: "lines" });
        gsap.from(split.lines, {
          yPercent: 105, duration: 1, stagger: 0.08, ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 88%", once: true },
        });
      });

      const reveals = all("[data-t6-reveal]");
      if (reveals.length) {
        gsap.set(reveals, { autoAlpha: 0, y: 30 * amp });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: "power3.out", overwrite: true }),
        });
      }
    }, root);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener("load", refresh);
      cleanups.forEach((cleanup) => cleanup());
      context.revert();
    };
  }, [rootRef, enabled, intensity]);
}
