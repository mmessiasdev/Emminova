import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { LandingHotspot, LandingSideImage, LandingSideImageSlide } from "@landing/model/landingTypes";
import { interpolateLandingText } from "./interpolateLandingText";
import styles from "./heroSideImage.module.css";

/**
 * Imagem lateral do hero (`side_image` no hero.json), comum a todos os temas.
 *
 * - Altura maxima fixa (`max_height`, padrao 560px e no maximo 68% da tela): a largura segue a
 *   proporcao real da imagem, entao imagens "de celular" nao esticam o hero.
 * - A area dos passos e exatamente a da imagem (sem recorte): cada passo fica em % da
 *   largura/altura dela e aponta para o mesmo ponto em qualquer tema e resolucao.
 * - Passar o mouse mostra a explicacao; clicar fixa (clicar de novo fecha); Esc e clique fora
 *   fecham. Toque e teclado (Enter/Espaco) usam o clique.
 * - Slides trocam automaticamente e a barra inferior permite ver o progresso e selecionar um item.
 *
 * Cores: cada tema pode definir `--hotspot-accent`, `--hotspot-on-accent`,
 * `--hotspot-surface`, `--hotspot-text` e `--hotspot-border`.
 */

interface HeroSideImageProps {
  image: LandingSideImage;
  className?: string;
  /** Prefixo da legenda (ex.: "FIG. 01 — " no theme3). */
  captionPrefix?: string;
  /** Imagem acima da dobra: carrega com prioridade. */
  priority?: boolean;
  /** Variaveis --hotspot-* do tema (ex.: theme1 usa as cores do Tailwind). */
  style?: CSSProperties;
}

type Open = { id: string; pinned: boolean } | null;

/** Hover so para mouse: toque e caneta usam o clique (sem tipo = mouse). */
const isMouse = (event: ReactPointerEvent) => !event.pointerType || event.pointerType === "mouse";

const text = (value?: string) => (value ? interpolateLandingText(value) : "");

/** Lado da explicacao para nao sair da imagem. */
const placement = (step: LandingHotspot) => [
  step.x > 60 ? styles.alignEnd : step.x < 40 ? styles.alignStart : styles.alignCenter,
  step.y > 62 ? styles.above : styles.below,
].join(" ");

/** Cores resolvidas do tema, levadas para o modal que fica fora da arvore do tema. */
const THEME_VARS = ["--hs-accent", "--hs-on-accent", "--hs-surface", "--hs-text", "--hs-border"] as const;

const DEFAULT_RATIO = 16 / 9;

interface CanvasProps {
  image: LandingSideImageSlide;
  open: Open;
  idSuffix: string;
  priority: boolean;
  className?: string;
  imageClassName?: string;
  buttons: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onEnter: (step: LandingHotspot) => (event: ReactPointerEvent) => void;
  onLeave: (step: LandingHotspot) => (event: ReactPointerEvent) => void;
  onClick: (step: LandingHotspot) => () => void;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
  children?: React.ReactNode;
}

/** Imagem + passos. A area tem o tamanho exato da imagem desenhada. */
function Canvas({
  image, open, idSuffix, priority, className = "", imageClassName = "", buttons,
  onEnter, onLeave, onClick, onLoad, children,
}: CanvasProps) {
  return (
    <div className={`${styles.canvas} ${className}`}>
      <img
        className={`${styles.image} ${imageClassName}`}
        src={image.media.url}
        alt={image.media.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={onLoad}
        // Imagem acima da dobra: o navegador baixa antes (melhora o LCP do Google).
        // Minusculo: o React 18 nao conhece `fetchPriority` e so repassa o atributo assim.
        {...(priority ? { fetchpriority: "high" } : {})}
      />
      {image.steps.map((step) => {
        const isOpen = open?.id === step.id;
        const legendId = `hero-side-legend-${step.id}${idSuffix}`;
        return (
          <div
            key={step.id}
            className={`${styles.hotspot} ${isOpen ? styles.isOpen : ""}`}
            style={{ left: `${step.x}%`, top: `${step.y}%` }}
            data-hotspot
            onPointerEnter={onEnter(step)}
            onPointerLeave={onLeave(step)}
          >
            <button
              ref={(node) => { buttons.current[`${step.id}${idSuffix}`] = node; }}
              type="button"
              className={styles.marker}
              aria-expanded={isOpen}
              aria-controls={legendId}
              aria-label={`Passo ${step.number}${step.title ? `: ${text(step.title)}` : ""}`}
              onClick={onClick(step)}
            >
              {step.number}
            </button>
            <div id={legendId} className={`${styles.legend} ${placement(step)}`} role="note" hidden={!isOpen}>
              {step.title && <strong>{text(step.title)}</strong>}
              <span>{text(step.description)}</span>
            </div>
          </div>
        );
      })}
      {children}
    </div>
  );
}

export function HeroSideImage({ image, className = "", captionPrefix = "", priority = true, style }: HeroSideImageProps) {
  const slides = image.slides?.length ? image.slides : [image];
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [full, setFull] = useState(false);
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null);
  const [ratio, setRatio] = useState(DEFAULT_RATIO);
  const [themeVars, setThemeVars] = useState<CSSProperties>({});
  const openRef = useRef<Open>(null);
  openRef.current = open;
  const rootRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const suffix = full ? "-full" : "";
  const activeImage = slides[activeIndex] ?? slides[0];
  const canNavigate = slides.length > 1;
  const autoPaused = hovered || Boolean(open) || full || reducedMotion;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const selectSlide = useCallback((index: number) => {
    if (index === activeIndex) return;
    setOpen(null);
    setLeavingIndex(activeIndex);
    setActiveIndex(index);
  }, [activeIndex]);

  const changeSlide = useCallback((direction: 1 | -1) => {
    selectSlide((activeIndex + direction + slides.length) % slides.length);
  }, [activeIndex, selectSlide, slides.length]);

  useEffect(() => {
    if (leavingIndex === null) return undefined;
    const timer = window.setTimeout(() => setLeavingIndex(null), 480);
    return () => window.clearTimeout(timer);
  }, [leavingIndex]);

  useEffect(() => {
    if (!canNavigate || autoPaused) return undefined;
    const timer = window.setTimeout(() => changeSlide(1), image.slideDurationMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, autoPaused, canNavigate, changeSlide, image.slideDurationMs]);

  const close = useCallback((refocus = false) => {
    const current = openRef.current;
    if (refocus && current) buttons.current[`${current.id}${suffix}`]?.focus();
    setOpen(null);
  }, [suffix]);

  // Esc e clique fora fecham a explicacao aberta.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const area = full ? dialogRef.current : rootRef.current;
      close(area?.contains(document.activeElement) ?? false);
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.("[data-hotspot]")) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close, full]);

  // O modal preserva a experiencia visual original de tela cheia e mantem o foco nele.
  useEffect(() => {
    if (!full) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !openRef.current) setFull(false);
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button"));
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const expand = expandRef.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      expand?.focus();
    };
  }, [full]);

  const onEnter = (step: LandingHotspot) => (event: ReactPointerEvent) => {
    if (!isMouse(event)) return;
    setOpen((current) => (current?.pinned ? current : { id: step.id, pinned: false }));
  };
  const onLeave = (step: LandingHotspot) => (event: ReactPointerEvent) => {
    if (!isMouse(event)) return;
    setOpen((current) => (current && current.id === step.id && !current.pinned ? null : current));
  };
  const onClick = (step: LandingHotspot) => () => {
    setOpen((current) => (current?.id === step.id && current.pinned ? null : { id: step.id, pinned: true }));
  };

  // Proporcao real da imagem: define a largura para a altura maxima (sem esticar).
  const onLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) setRatio(naturalWidth / naturalHeight);
  };

  const caption = text(activeImage.caption);
  const leavingImage = leavingIndex === null ? null : slides[leavingIndex];
  const sizing = {
    "--hs-ratio": ratio,
    "--hs-slide-duration": `${image.slideDurationMs}ms`,
    ...(image.maxHeight ? { "--hs-max-height": `${image.maxHeight}px` } : {}),
    ...(image.radius !== undefined ? { "--hs-radius": `${image.radius}px` } : {}),
  } as CSSProperties;
  const canvasProps = { image: activeImage, open, buttons, onEnter, onLeave, onClick };
  const openFull = () => {
    const computed = rootRef.current ? getComputedStyle(rootRef.current) : null;
    const vars: Record<string, string> = {};
    THEME_VARS.forEach((name) => {
      const value = computed?.getPropertyValue(name).trim();
      if (value) vars[name.replace("--hs-", "--hotspot-")] = value;
    });
    setThemeVars(vars as CSSProperties);
    setOpen(null);
    setFull(true);
  };
  const closeFull = () => { setOpen(null); setFull(false); };
  const allowFull = image.fullscreen !== false;

  return (
    <figure
      ref={rootRef}
      className={`${styles.root} ${className}`}
      style={{ ...sizing, ...style }}
      data-hero-side-image
    data-paused={autoPaused}
      onPointerEnter={(event) => { if (isMouse(event)) setHovered(true); }}
      onPointerLeave={(event) => { if (isMouse(event)) setHovered(false); }}
    >
      {caption && <figcaption className={styles.caption}>{captionPrefix}{caption}</figcaption>}
      <div className={styles.slideViewport}>
        {leavingImage && (
          <img
            className={styles.leavingImage}
            src={leavingImage.media.url}
            alt=""
            aria-hidden="true"
          />
        )}
        <Canvas
          key={activeIndex}
          {...canvasProps}
          idSuffix=""
          className={styles.enteringCanvas}
          priority={priority && activeIndex === 0}
          onLoad={onLoad}
        />
      </div>
      <div className={styles.carouselActions}>
        {canNavigate && (
          <>
            <button
              type="button"
              className={`${styles.slideControl} ${styles.previous}`}
              onClick={() => changeSlide(-1)}
              aria-label="Slide anterior"
            >
              <ChevronLeft size={19} aria-hidden />
            </button>
            <div className={styles.progress} aria-label={`Slide ${activeIndex + 1} de ${slides.length}`}>
              <div className={styles.progressSegments}>
                {slides.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={`${slide.media.url}-${index}`}
                      type="button"
                      className={`${styles.progressSegment} ${isActive ? styles.progressActive : ""} ${index < activeIndex ? styles.progressComplete : ""}`}
                      onClick={() => selectSlide(index)}
                      aria-label={`Mostrar slide ${index + 1} de ${slides.length}`}
                      aria-current={isActive ? "step" : undefined}
                    >
                      <span className={styles.progressFill} />
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              className={`${styles.slideControl} ${styles.next}`}
              onClick={() => changeSlide(1)}
              aria-label="Próximo slide"
            >
              <ChevronRight size={19} aria-hidden />
            </button>
          </>
        )}
        {allowFull && <button ref={expandRef} type="button" className={styles.expand} onClick={openFull} aria-label="Ver imagem em tela cheia" title="Tela cheia"><Maximize2 size={16} aria-hidden /></button>}
      </div>
      {full && createPortal(
        <div className={styles.overlay} style={{ ...sizing, ...themeVars }} onClick={(event) => { if (event.target === event.currentTarget) closeFull(); }}>
          <div ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-label={activeImage.media.alt || caption || "Imagem em tela cheia"}>
            <Canvas {...canvasProps} idSuffix="-full" priority className={styles.fullCanvas} imageClassName={styles.fullImage} />
            {caption && <p className={styles.fullCaption}>{caption}</p>}
            <button ref={closeRef} type="button" className={styles.closeFull} onClick={closeFull} aria-label="Fechar tela cheia"><X size={20} aria-hidden /></button>
          </div>
        </div>,
        document.body,
      )}
    </figure>
  );
}
