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
 * Animacoes de rolagem do theme2 (inspiradas em sites editoriais com GSAP):
 * titulo do hero letra a letra, fundo com parallax, titulos que sobem por linha,
 * paragrafo que "acende" palavra a palavra, midia que expande, cards empilhados,
 * passos com midia fixa e rodape com parallax.
 *
 * Os elementos sao marcados com `data-t2-*` no markup. Sem `enabled` (mobile,
 * movimento reduzido ou landing.json) nada e criado e o conteudo fica no estado final.
 */
export function useTheme2Motion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  intensity: LandingMotionIntensity,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return undefined;

    gsap.registerPlugin(ScrollTrigger, SplitText);
    const amp = landingMotionScale[intensity] || 1;
    const all = <T extends Element = HTMLElement>(selector: string) => Array.from(root.querySelectorAll<T & HTMLElement>(selector));
    const one = (selector: string) => root.querySelector<HTMLElement>(selector);

    const context = gsap.context(() => {
      // ---------------------------------------------------------------- hero
      const hero = one("[data-t2-hero]");
      const heroTitle = one("[data-t2-hero-title]");
      if (heroTitle) {
        const split = SplitText.create(heroTitle, { type: "lines,words,chars", mask: "lines", ignore: ROTATING_WORD_SELECTOR });
        gsap.from(split.chars, {
          yPercent: 110,
          opacity: 0,
          duration: 1,
          stagger: 0.014,
          ease: "power4.out",
          delay: 0.15,
        });
      }
      const heroFades = all("[data-t2-hero-fade]");
      if (heroFades.length) {
        gsap.from(heroFades, { y: 28 * amp, opacity: 0, duration: 0.9, stagger: 0.1, delay: 0.55, ease: "power3.out" });
      }
      const heroMedia = one("[data-t2-hero-media]");
      if (hero && heroMedia) {
        gsap.fromTo(heroMedia, { scale: 1.12, yPercent: 0 }, {
          scale: 1,
          yPercent: 16 * amp,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
        });
      }
      const heroCopy = one("[data-t2-hero-copy]");
      if (hero && heroCopy) {
        gsap.to(heroCopy, {
          opacity: 0,
          y: -80 * amp,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "75% top", scrub: true },
        });
      }

      // ---------------------------------------------------------------- titulos
      all("[data-t2-eyebrow]").forEach((element) => {
        gsap.from(element, {
          y: 18, opacity: 0, duration: 0.8, ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 88%", once: true },
        });
      });
      all("[data-t2-heading]").forEach((element) => {
        const split = SplitText.create(element, { type: "lines,words", mask: "lines" });
        gsap.from(split.lines, {
          yPercent: 105, duration: 1.1, stagger: 0.09, ease: "power4.out",
          scrollTrigger: { trigger: element, start: "top 86%", once: true },
        });
      });
      all("[data-t2-rule]").forEach((element) => {
        gsap.fromTo(element, { scaleX: 0 }, {
          scaleX: 1, duration: 1.3, ease: "power3.inOut", transformOrigin: "left center",
          scrollTrigger: { trigger: element, start: "top 90%", once: true },
        });
      });

      // ---------------------------------------------------------------- texto que acende na rolagem
      all("[data-t2-highlight]").forEach((element) => {
        const split = SplitText.create(element, { type: "words" });
        gsap.fromTo(split.words, { opacity: 0.14 }, {
          opacity: 1, stagger: 0.1, ease: "none",
          scrollTrigger: { trigger: element, start: "top 80%", end: "bottom 45%", scrub: true },
        });
      });

      // ---------------------------------------------------------------- palavras saindo do desfoque
      all("[data-t2-words]").forEach((element) => {
        const split = SplitText.create(element, { type: "words" });
        gsap.from(split.words, {
          y: 22, opacity: 0, filter: "blur(6px)", duration: 0.6, stagger: 0.025, ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 82%", once: true },
        });
      });

      // ---------------------------------------------------------------- entrada de blocos (em lote)
      const reveals = all("[data-t2-reveal]");
      if (reveals.length) {
        gsap.set(reveals, { opacity: 0, y: 44 * amp });
        ScrollTrigger.batch(reveals, {
          start: "top 90%",
          once: true,
          onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: "power3.out", overwrite: true }),
        });
      }

      // ---------------------------------------------------------------- parallax de imagens
      all("[data-t2-parallax]").forEach((element) => {
        gsap.fromTo(element, { yPercent: -7 * amp }, {
          yPercent: 7 * amp, ease: "none",
          scrollTrigger: { trigger: element.parentElement ?? element, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      // ---------------------------------------------------------------- midia que expande ate a borda
      all("[data-t2-expand]").forEach((element) => {
        gsap.fromTo(element, { clipPath: "inset(9% 11% 9% 11% round 36px)" }, {
          clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
          scrollTrigger: { trigger: element, start: "top 88%", end: "center 55%", scrub: true },
        });
        const inner = element.querySelector<HTMLElement>("[data-t2-expand-media]");
        if (inner) {
          gsap.fromTo(inner, { scale: 1.18 }, {
            scale: 1, ease: "none",
            scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", scrub: true },
          });
        }
      });

      // ---------------------------------------------------------------- cards empilhados
      all("[data-t2-stack]").forEach((stack) => {
        const cards = Array.from(stack.querySelectorAll<HTMLElement>("[data-t2-stack-card]"));
        cards.forEach((card, index) => {
          const next = cards[index + 1];
          const body = card.querySelector<HTMLElement>("[data-t2-stack-body]");
          const shade = card.querySelector<HTMLElement>("[data-t2-stack-shade]");
          if (!next || !body) return;
          const trigger = { trigger: next, start: "top bottom", end: "top 18%", scrub: true };
          gsap.to(body, { scale: 1 - 0.07 * amp, rotate: (index % 2 ? 1.6 : -1.6) * amp, ease: "none", scrollTrigger: trigger });
          if (shade) gsap.to(shade, { opacity: 0.22, ease: "none", scrollTrigger: { ...trigger } });
        });
      });

      // ---------------------------------------------------------------- passos com midia fixa
      all("[data-t2-steps]").forEach((container) => {
        const steps = Array.from(container.querySelectorAll<HTMLElement>("[data-t2-step]"));
        const medias = Array.from(container.querySelectorAll<HTMLElement>("[data-t2-step-media]"));
        const activate = (active: number) => {
          steps.forEach((step, index) => { step.dataset.active = String(index === active); });
          medias.forEach((media, index) => { media.dataset.active = String(index === active); });
        };
        steps.forEach((step, index) => {
          ScrollTrigger.create({
            trigger: step,
            start: "top 62%",
            end: "bottom 62%",
            onToggle: (self) => { if (self.isActive) activate(index); },
          });
        });
        const progress = container.querySelector<HTMLElement>("[data-t2-steps-progress]");
        if (progress) {
          gsap.fromTo(progress, { scaleY: 0 }, {
            scaleY: 1, ease: "none", transformOrigin: "top center",
            scrollTrigger: { trigger: container, start: "top 60%", end: "bottom 60%", scrub: true },
          });
        }
      });

      // ---------------------------------------------------------------- CTA que cresce
      all("[data-t2-grow]").forEach((element) => {
        gsap.fromTo(element, { scale: 0.88, borderRadius: "48px" }, {
          scale: 1, borderRadius: "0px", ease: "none",
          scrollTrigger: { trigger: element, start: "top bottom", end: "top 30%", scrub: true },
        });
      });

      // ---------------------------------------------------------------- rodape revelado com parallax
      const footer = one("[data-t2-footer]");
      const footerInner = one("[data-t2-footer-inner]");
      if (footer && footerInner) {
        gsap.fromTo(footerInner, { yPercent: -28 * amp }, {
          yPercent: 0, ease: "none",
          scrollTrigger: { trigger: footer, start: "top bottom", end: "bottom bottom", scrub: true },
        });
      }
    }, root);

    // Fontes e imagens mudam a altura da pagina: recalcula os gatilhos.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener("load", refresh);
      context.revert();
    };
  }, [rootRef, enabled, intensity]);
}
