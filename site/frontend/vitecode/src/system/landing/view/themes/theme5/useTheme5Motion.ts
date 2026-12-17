import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  landingMotionScale,
  type LandingMotionIntensity,
} from "../../../controller/performance/landingPerformance";

/**
 * Animacoes de rolagem do theme5 (referencia visual: usemesh.com).
 *
 * - cena: ao sair do hero o fundo passa da cor de fundo para a primaria (camada fixa
 *   `data-t5-scene`) e volta depois das abas; o menu inverte sobre a cor;
 * - abas fixas: a rolagem avanca os passos (barra de progresso na aba ativa);
 * - espalhado -> unificado: cards girados se juntam e o painel unico surge;
 * - lista fixa de produtos: item ativo pela rolagem;
 * - frases que acendem palavra a palavra; entradas em cascata; brilho que segue o cursor.
 *
 * Marcacao por `data-t5-*`. Sem `enabled` nada e criado e o conteudo fica no estado final.
 */
export function useTheme5Motion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  intensity: LandingMotionIntensity,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    gsap.registerPlugin(ScrollTrigger);
    const amp = landingMotionScale[intensity] || 1;
    const all = <T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = root) =>
      Array.from(scope.querySelectorAll<T>(selector));
    const one = <T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = root) =>
      scope.querySelector<T>(selector);
    const cleanups: (() => void)[] = [];
    const setActive = (elements: HTMLElement[], active: number) =>
      elements.forEach((element, index) => { element.dataset.active = String(index === active); });

    const context = gsap.context(() => {
      // ---------------------------------------------------------------- hero saindo
      const hero = one("[data-t5-hero]");
      const heroCopy = hero ? all("[data-t5-hero-out]", hero) : [];
      if (hero && heroCopy.length) {
        gsap.to(heroCopy, {
          y: -90 * amp, autoAlpha: 0, ease: "none", stagger: 0.05,
          scrollTrigger: { trigger: hero, start: "top top", end: "70% top", scrub: true },
        });
      }

      // ---------------------------------------------------------------- cena: fundo -> primaria nas abas
      // A pagina inteira "vira" a cor primaria enquanto o passo a passo esta na tela
      // (independe da ordem das secoes no landing.json).
      const scene = one("[data-t5-scene]");
      const tabsStage = one("[data-t5-tabs-stage]");
      if (scene && tabsStage) {
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: tabsStage, start: "top 85%", end: "bottom 15%", scrub: true },
        })
          .fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.12 })
          .to(scene, { opacity: 1, duration: 0.76 })
          .to(scene, { opacity: 0, duration: 0.12 });
        // Menu invertido enquanto o fundo esta na cor primaria.
        ScrollTrigger.create({
          trigger: tabsStage,
          start: "top 40%",
          end: "bottom 60%",
          onToggle: (self) => { root.dataset.t5Inverse = String(self.isActive); },
        });
      }

      // ---------------------------------------------------------------- abas fixas
      if (tabsStage) {
        const tabs = all("[data-t5-tab]", tabsStage);
        const panels = all("[data-t5-panel]", tabsStage);
        const bars = all("[data-t5-tab-bar]", tabsStage);
        tabsStage.dataset.ready = "true";
        setActive(tabs, 0);
        setActive(panels, 0);
        const trigger = ScrollTrigger.create({
          trigger: tabsStage,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            const scaled = Math.min(0.9999, self.progress) * tabs.length;
            const active = Math.min(tabs.length - 1, Math.floor(scaled));
            setActive(tabs, active);
            setActive(panels, active);
            bars.forEach((bar, index) => {
              const value = index < active ? 1 : index === active ? scaled - active : 0;
              bar.style.transform = `scaleX(${value.toFixed(3)})`;
            });
          },
        });
        // Clique na aba rola ate o passo correspondente.
        tabs.forEach((tab, index) => {
          const onClick = () => {
            const start = trigger.start;
            const span = trigger.end - trigger.start;
            window.scrollTo({ top: start + (span * (index + 0.5)) / tabs.length, behavior: "smooth" });
          };
          tab.addEventListener("click", onClick);
          cleanups.push(() => tab.removeEventListener("click", onClick));
        });
      }

      // ---------------------------------------------------------------- espalhado -> unificado
      const gather = one("[data-t5-gather-stage]");
      if (gather) {
        const cards = all("[data-t5-scatter]", gather);
        const panel = one("[data-t5-unified]", gather);
        const rows = all("[data-t5-unified-row]", gather);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: gather, start: "top top", end: "bottom bottom", scrub: 0.8 },
        });
        cards.forEach((card, index) => {
          const x = Number(card.dataset.x || 0) * amp;
          const y = Number(card.dataset.y || 0) * amp;
          const r = Number(card.dataset.r || 0);
          tl.fromTo(card, { x, y, rotate: r, scale: 0.6, autoAlpha: 0 }, {
            scale: 1, autoAlpha: 1, duration: 0.35,
          }, index * 0.05);
          tl.to(card, { x: 0, y: 0, rotate: 0, scale: 0.7, autoAlpha: 0, duration: 0.6 }, 0.75 + index * 0.03);
        });
        if (panel) tl.fromTo(panel, { autoAlpha: 0, scale: 0.85, y: 40 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.5 }, 1.1);
        rows.forEach((row, index) => {
          tl.call(() => { row.dataset.done = "false"; }, [], 1.15 + index * 0.12);
          tl.to(row, { autoAlpha: 1, x: 0, duration: 0.15 }, 1.2 + index * 0.12);
          tl.call(() => { row.dataset.done = "true"; }, [], 1.32 + index * 0.12);
        });
        if (rows.length) gsap.set(rows, { autoAlpha: 0, x: -16 });
        tl.to({}, { duration: 0.6 });
      }

      // ---------------------------------------------------------------- lista fixa de produtos
      const list = one("[data-t5-list-stage]");
      if (list) {
        const items = all("[data-t5-list-item]", list);
        const medias = all("[data-t5-list-media]", list);
        const fill = one("[data-t5-rail-fill]", list);
        const dots = all("[data-t5-rail-dot]", list);
        list.dataset.ready = "true";
        setActive(items, 0);
        setActive(medias, 0);
        setActive(dots, 0);
        const listTrigger = ScrollTrigger.create({
          trigger: list,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            const active = Math.min(items.length - 1, Math.floor(Math.min(0.9999, self.progress) * items.length));
            setActive(items, active);
            setActive(medias, active);
            dots.forEach((dot, index) => { dot.dataset.active = String(index <= active); });
            if (fill) fill.style.transform = `scaleY(${self.progress.toFixed(3)})`;
          },
        });
        // Clique no ponto rola ate o item correspondente.
        dots.forEach((dot, index) => {
          const onClick = () => {
            const span = listTrigger.end - listTrigger.start;
            window.scrollTo({ top: listTrigger.start + (span * (index + 0.5)) / items.length, behavior: "smooth" });
          };
          dot.addEventListener("click", onClick);
          cleanups.push(() => dot.removeEventListener("click", onClick));
        });
      }

      // ---------------------------------------------------------------- frases que acendem
      all("[data-t5-fill]").forEach((element) => {
        const words = all("[data-t5-word]", element);
        gsap.fromTo(words, { opacity: 0.16 }, {
          opacity: 1, stagger: 0.08, ease: "none",
          scrollTrigger: { trigger: element, start: "top 85%", end: "bottom 55%", scrub: true },
        });
      });

      // ---------------------------------------------------------------- entradas
      const reveals = all("[data-t5-reveal]");
      if (reveals.length) {
        gsap.set(reveals, { autoAlpha: 0, y: 28 * amp });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: "power3.out", overwrite: true }),
        });
      }

      // ---------------------------------------------------------------- brilho que segue o cursor
      all("[data-t5-glow-host]").forEach((host) => {
        let frame = 0;
        let idle = 0;
        const onMove = (event: PointerEvent) => {
          const box = host.getBoundingClientRect();
          const x = event.clientX - box.left;
          const y = event.clientY - box.top;
          host.dataset.glow = "on";
          if (!frame) {
            frame = requestAnimationFrame(() => {
              frame = 0;
              host.style.setProperty("--t5-mx", `${x}px`);
              host.style.setProperty("--t5-my", `${y}px`);
            });
          }
          window.clearTimeout(idle);
          idle = window.setTimeout(() => { host.dataset.glow = "off"; }, 900);
        };
        const onLeave = () => { host.dataset.glow = "off"; };
        host.addEventListener("pointermove", onMove, { passive: true });
        host.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          host.removeEventListener("pointermove", onMove);
          host.removeEventListener("pointerleave", onLeave);
          if (frame) cancelAnimationFrame(frame);
          window.clearTimeout(idle);
        });
      });
    }, root);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener("load", refresh);
      cleanups.forEach((cleanup) => cleanup());
      delete root.dataset.t5Inverse;
      context.revert();
    };
  }, [rootRef, enabled, intensity]);
}
