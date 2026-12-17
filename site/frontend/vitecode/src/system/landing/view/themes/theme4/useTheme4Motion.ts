import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ROTATING_WORD_SELECTOR } from "../../shared/RotatingHeroTitle";
import {
  landingMotionScale,
  type LandingMotionIntensity,
} from "../../../controller/performance/landingPerformance";

/**
 * Animacoes de rolagem do theme4 (referencia visual: ethicallifeworld.com/about).
 *
 * Palcos fixos (CSS sticky dentro de containers altos) com timelines "scrub":
 * - hero: titulo gigante explode (cresce, metades giram em 3D e some) e o conteudo entra;
 * - sobre: frase acende palavra a palavra e capsulas de imagem se abrem no texto;
 * - beneficios: linhas giram em 3D sobre a foto e polaroides andam em velocidades diferentes;
 * - depoimentos: cards em leque girando com a rolagem;
 * - produtos: colina sobe, card de compra entra girado e os produtos trocam pela rolagem.
 * Mais: formas flutuantes seguem o mouse, barra de progresso, titulos por linha, cascatas.
 *
 * Marcacao por `data-t4-*`. Sem `enabled` nada e criado e o conteudo fica no estado final.
 */
export function useTheme4Motion(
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

    const context = gsap.context(() => {
      // ---------------------------------------------------------------- progresso de leitura
      const progress = one("[data-t4-progress]");
      if (progress) {
        gsap.fromTo(progress, { scaleX: 0 }, {
          scaleX: 1, ease: "none",
          scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6 },
        });
      }

      // ---------------------------------------------------------------- hero
      const heroStage = one("[data-t4-hero-stage]");
      const heroTitle = one("[data-t4-hero-title]");
      if (heroStage && heroTitle) {
        const split = SplitText.create(heroTitle, { type: "lines", mask: "lines", ignore: ROTATING_WORD_SELECTOR });
        // Entrada ao carregar: linhas sobem de dentro da mascara.
        gsap.from(split.lines, { yPercent: 105, duration: 1.15, stagger: 0.09, ease: "power4.out", delay: 0.1 });

        const masks = (split.masks?.length ? split.masks : split.lines) as HTMLElement[];
        const half = Math.ceil(masks.length / 2);
        const content = one("[data-t4-hero-content]", heroStage);
        const side = one("[data-t4-hero-side]", heroStage);
        const fade = all("[data-t4-hero-fade]", heroStage);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: heroStage, start: "top top", end: "bottom bottom", scrub: 0.8 },
        });
        tl.to(heroTitle, { scale: 1 + 2.4 * amp, opacity: 0, duration: 1 }, 0)
          .to(masks.slice(0, half), { yPercent: -50, rotateX: 70, transformOrigin: "50% 100%", duration: 1 }, 0)
          .to(masks.slice(half), { yPercent: 50, rotateX: -70, transformOrigin: "50% 0%", duration: 1 }, 0)
          .to("[data-t4-hero-glow]", { scale: 1.6, opacity: 0.55, duration: 1.4 }, 0);
        if (content) tl.fromTo(content, { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0.75);
        if (fade.length) tl.fromTo(fade, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.5 }, 0.85);
        if (side) {
          tl.fromTo(side, { xPercent: 35, rotate: 10 * amp, autoAlpha: 0, transformOrigin: "100% 100%" }, {
            xPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.9, ease: "power2.out",
          }, 0.85);
        }
        tl.to({}, { duration: 0.8 });
      }

      // ---------------------------------------------------------------- formas flutuantes
      const floats = all("[data-t4-float]");
      floats.forEach((element) => {
        const depth = Number(element.dataset.t4Float) || 1;
        gsap.to(element, {
          yPercent: -70 * depth * amp, ease: "none",
          scrollTrigger: {
            trigger: element.closest("section") ?? element,
            start: "top bottom", end: "bottom top", scrub: true,
          },
        });
      });
      if (floats.length && window.matchMedia?.("(pointer: fine)").matches) {
        let frame = 0;
        const onMove = (event: MouseEvent) => {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            const dx = (event.clientX / window.innerWidth - 0.5) * 2;
            const dy = (event.clientY / window.innerHeight - 0.5) * 2;
            floats.forEach((element) => {
              const depth = Number(element.dataset.t4Float) || 1;
              const inner = element.firstElementChild as HTMLElement | null;
              if (inner) gsap.to(inner, { x: dx * -22 * depth * amp, y: dy * -30 * depth * amp, duration: 3, ease: "power2.out", overwrite: "auto" });
            });
          });
        };
        window.addEventListener("mousemove", onMove, { passive: true });
        cleanups.push(() => {
          window.removeEventListener("mousemove", onMove);
          if (frame) cancelAnimationFrame(frame);
        });
      }

      // ---------------------------------------------------------------- sobre: frase que acende + capsulas
      const statementStage = one("[data-t4-statement-stage]");
      if (statementStage) {
        const words = all("[data-t4-word]", statementStage);
        const pills = all("[data-t4-pill]", statementStage);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: statementStage, start: "top top", end: "bottom bottom", scrub: 1 },
        });
        tl.fromTo(words, { opacity: 0.1 }, { opacity: 1, stagger: 0.06, duration: 1 }, 0);
        if (pills.length) tl.from(pills, { width: 0, marginInline: 0, duration: 1.4, stagger: 0.4 }, 0.6);
        tl.to({}, { duration: 1 })
          .to("[data-t4-statement]", { scale: 0.6, autoAlpha: 0, duration: 1.2 })
          .to("[data-t4-statement-glow]", { scale: 0.4, autoAlpha: 0, duration: 1.2 }, "<");
      }

      // Foto inclinada e texto girando para entrar (painel do fundador da referencia).
      all("[data-t4-tilt]").forEach((block) => {
        const photo = one("[data-t4-tilt-photo]", block);
        const copy = one("[data-t4-tilt-copy]", block);
        if (photo) {
          gsap.fromTo(photo, { rotate: -16 * amp, yPercent: 14, scale: 0.88 }, {
            rotate: -4 * amp, yPercent: -6, scale: 1, ease: "none",
            scrollTrigger: { trigger: block, start: "top bottom", end: "bottom top", scrub: 1 },
          });
        }
        if (copy) {
          gsap.fromTo(copy, { xPercent: 45, rotate: -14 * amp, autoAlpha: 0, transformOrigin: "0% 0%" }, {
            xPercent: 0, rotate: 0, autoAlpha: 1, ease: "none",
            scrollTrigger: { trigger: block, start: "top 85%", end: "center 55%", scrub: 1 },
          });
        }
      });

      // ---------------------------------------------------------------- beneficios: bloco cinetico
      all("[data-t4-kinetic]").forEach((block) => {
        const background = one("[data-t4-kinetic-bg]", block);
        if (background) {
          gsap.fromTo(background, { scale: 1.25, opacity: 0 }, {
            scale: 1, opacity: 1, ease: "none",
            scrollTrigger: { trigger: block, start: "top 90%", end: "top 20%", scrub: true },
          });
        }
        const lines = all("[data-t4-kinetic-line]", block);
        if (lines.length) {
          gsap.from(lines, {
            rotateX: -100, yPercent: -5, opacity: 0, transformOrigin: "50% 0%", stagger: 0.25, ease: "none",
            scrollTrigger: { trigger: block, start: "top 70%", end: "center 45%", scrub: 1 },
          });
        }
        all("[data-t4-move]", block).forEach((element) => {
          gsap.from(element, {
            x: Number(element.dataset.moveX || 0) * amp,
            y: Number(element.dataset.moveY || 0) * amp,
            rotation: Number(element.dataset.rotate || 0),
            ease: "none",
            scrollTrigger: { trigger: element, start: "top bottom", end: "bottom -30%", scrub: true },
          });
        });
      });

      // ---------------------------------------------------------------- depoimentos em leque
      const fanStage = one("[data-t4-fan-stage]");
      if (fanStage) {
        const cards = all("[data-t4-fan-card]", fanStage);
        gsap.fromTo(cards, { rotation: 32 * amp }, {
          rotation: -32 * amp, ease: "power1.inOut", stagger: 0.14,
          scrollTrigger: { trigger: fanStage, start: "top top", end: "bottom bottom", scrub: true },
        });
      }

      // ---------------------------------------------------------------- palco de produtos
      const productStage = one("[data-t4-product-stage]");
      if (productStage) {
        const items = all("[data-t4-product]", productStage);
        const medias = all("[data-t4-product-media]", productStage);
        const dots = all("[data-t4-product-dot]", productStage);
        const activate = (active: number) => {
          [items, medias, dots].forEach((group) => group.forEach((element, index) => {
            element.dataset.active = String(index === active);
          }));
        };
        activate(0);
        productStage.dataset.ready = "true";

        // Entrada enquanto o palco sobe na tela: quando ele fixa, tudo ja esta montado
        // (antes a entrada acontecia com a tela fixa e parecia uma tela em branco).
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: productStage, start: "top 85%", end: "top top", scrub: 0.6 },
        })
          .from("[data-t4-hill]", { yPercent: 100, duration: 1 }, 0)
          .from("[data-t4-giant] [data-t4-char]", { opacity: 0, yPercent: 40, stagger: 0.04, duration: 0.8 }, 0)
          .from("[data-t4-buy]", { rotate: 24 * amp, xPercent: 60, scale: 0.9, transformOrigin: "0% 100%", duration: 1 }, 0.1)
          .from("[data-t4-product-stack]", { yPercent: 20, autoAlpha: 0, scale: 0.9, duration: 0.8 }, 0.2);

        // Com o palco fixo, a rolagem so troca o produto ativo.
        ScrollTrigger.create({
          trigger: productStage,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            activate(Math.min(items.length - 1, Math.floor(Math.min(0.999, self.progress) * items.length)));
          },
        });
      }

      // ---------------------------------------------------------------- titulos e entradas
      all("[data-t4-heading]").forEach((element) => {
        const split = SplitText.create(element, { type: "lines", mask: "lines" });
        gsap.from(split.lines, {
          yPercent: 110, rotateX: -40, transformOrigin: "50% 0%", duration: 1.1, stagger: 0.1, ease: "power4.out",
          scrollTrigger: { trigger: element, start: "top 88%", once: true },
        });
      });

      const reveals = all("[data-t4-reveal]");
      if (reveals.length) {
        gsap.set(reveals, { autoAlpha: 0, y: 50 * amp });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09, ease: "power3.out", overwrite: true }),
        });
      }

      all("[data-t4-parallax]").forEach((element) => {
        gsap.fromTo(element, { yPercent: -10 * amp }, {
          yPercent: 10 * amp, ease: "none",
          scrollTrigger: { trigger: element.parentElement ?? element, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      all("[data-t4-zoom]").forEach((element) => {
        gsap.fromTo(element, { scale: 0.82, borderRadius: "64px" }, {
          scale: 1, borderRadius: "28px", ease: "none",
          scrollTrigger: { trigger: element, start: "top bottom", end: "center 60%", scrub: true },
        });
      });

      all("[data-t4-wordmark]").forEach((element) => {
        gsap.from(all("[data-t4-char]", element), {
          yPercent: 105, duration: 1, stagger: 0.05, ease: "power4.out",
          scrollTrigger: { trigger: element, start: "top 92%", once: true },
        });
      });

      const staggers = all("[data-t4-stagger]");
      if (staggers.length) {
        gsap.from(staggers, {
          yPercent: 80, autoAlpha: 0, duration: 0.6, stagger: 0.03, ease: "power2.out",
          scrollTrigger: { trigger: staggers[0], start: "top 92%", toggleActions: "play none none reverse" },
        });
      }
    }, root);

    // Fontes e imagens mudam a altura da pagina: recalcula os gatilhos.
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
