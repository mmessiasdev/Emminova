import { useEffect, type RefObject } from "react";

/**
 * Feixe de fibras opticas na margem esquerda do theme3.
 *
 * Cada elemento marcado com `data-t3-fiber` (rotulo de secao) recebe uma fibra que desce
 * do feixe no topo e dobra ate ele, terminando num conector. Com movimento liberado a
 * fibra "acende" conforme a rolagem (com suavizacao) e o conector liga quando ela chega.
 * Sem movimento as fibras aparecem completas. O SVG e montado fora do React para nao
 * re-renderizar a pagina a cada quadro.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
/** Cores das fibras: variaveis do tema, que vem do branding.ts (`--t3-fiber-0..5`). */
const FIBER_TONES = 6;
const MAX_FIBERS = 12;
const fiberColor = (index: number) => `var(--t3-fiber-${index % FIBER_TONES})`;

const FIBER_GAP = 3;
const CORNER = 6;
const CONNECTOR_W = 9;
/** Comprimento (px) da luz que corre na ponta da fibra. */
const TIP_PX = 18;
const MIN_GUTTER = 96;
const FILL_LINE = 0.72;

interface Fiber {
  group: SVGGElement;
  track: SVGPathElement;
  core: SVGPathElement;
  tip: SVGPathElement;
  connector: SVGGElement;
  top: number;
  target: number;
  vertical: number;
  horizontal: number;
  lit: boolean | null;
}

const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) => {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  parent.appendChild(node);
  return node;
};

export function useFiberBundle(
  rootRef: RefObject<HTMLElement | null>,
  svgRef: RefObject<SVGSVGElement | null>,
  animate: boolean,
) {
  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return undefined;

    let fibers: Fiber[] = [];
    let rootTop = 0;
    let maxTarget = 0;
    let shown = 0;
    let frame = 0;
    let last = 0;
    let layoutQueued = 0;

    const relative = (node: Element) => {
      const box = node.getBoundingClientRect();
      const base = root.getBoundingClientRect();
      return { top: box.top - base.top, left: box.left - base.left, height: box.height };
    };

    const build = () => {
      layoutQueued = 0;
      svg.replaceChildren();
      fibers = [];
      const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-t3-fiber]"))
        .filter((node) => node.offsetParent !== null)
        .slice(0, MAX_FIBERS);
      const header = root.querySelector<HTMLElement>("[data-t3-header]");
      if (!targets.length) {
        svg.style.height = "0px";
        return;
      }

      const positions = targets.map(relative);
      const contentLeft = Math.min(...positions.map((pos) => pos.left));
      // Sem espaco na margem (telas estreitas): nada de fibra.
      if (contentLeft < MIN_GUTTER) {
        svg.style.height = "0px";
        return;
      }

      rootTop = root.getBoundingClientRect().top + window.scrollY;
      const top = (header ? relative(header).top + header.offsetHeight : 80) + 8;
      const firstX = Math.round(contentLeft - 46) + 0.5;
      const endX = contentLeft - CONNECTOR_W - 8;
      const jacketLeft = firstX - (targets.length - 1) * FIBER_GAP - 4;

      el("rect", { class: "t3-jacket", x: jacketLeft, y: 0, width: (targets.length - 1) * FIBER_GAP + 8, height: top, rx: 2 }, svg);

      targets.forEach((target, index) => {
        const pos = positions[index];
        const color = fiberColor(index);
        const x = firstX - index * FIBER_GAP;
        const y = Math.round(pos.top + Math.min(pos.height / 2, 24)) + 0.5;
        const d = `M${x} ${top}V${y - CORNER}Q${x} ${y} ${x + CORNER} ${y}H${endX}`;
        const group = el("g", { class: "t3-fiber" }, svg);
        // Cor via style: atributos SVG nao resolvem var().
        const track = el("path", { class: "t3-track", d, style: `stroke:${color}` }, group);
        const core = el("path", { class: "t3-core", d, style: `stroke:${color}`, pathLength: 1 }, group);
        const tip = el("path", { class: "t3-tip", d, pathLength: 1 }, group);
        const connector = el("g", { class: "t3-connector" }, group);
        connector.setAttribute("style", `color:${color}`);
        el("rect", { x: endX, y: y - 3.5, width: CONNECTOR_W, height: 7, rx: 1.5, style: `fill:${color}` }, connector);
        el("rect", { class: "t3-ferrule", x: endX + CONNECTOR_W, y: y - 1.75, width: 4, height: 3.5, rx: 0.8 }, connector);
        fibers.push({
          group, track, core, tip, connector,
          top,
          target: y,
          vertical: Math.max(1, y - CORNER - top),
          horizontal: Math.max(1, endX - x - CORNER) + CORNER * 1.15,
          lit: null,
        });
      });

      maxTarget = Math.max(...fibers.map((fiber) => fiber.target)) + 90;
      svg.style.height = `${Math.ceil(maxTarget + 20)}px`;
      shown = animate ? Math.min(shown || top, maxTarget) : maxTarget;
      paint();
      if (animate) request();
    };

    /** Desenha cada fibra ate a linha `shown` (coordenadas da raiz). */
    const paint = () => {
      fibers.forEach((fiber) => {
        const down = Math.min(fiber.vertical, Math.max(0, shown - fiber.top));
        const across = shown >= fiber.target ? fiber.horizontal * Math.min(1, (shown - fiber.target) / 80) : 0;
        const fraction = Math.min(1, (down + across) / (fiber.vertical + fiber.horizontal));
        fiber.core.style.strokeDashoffset = String(1 - fraction);
        const tip = TIP_PX / (fiber.vertical + fiber.horizontal);
        const tipStart = Math.max(0, fraction - tip);
        fiber.tip.setAttribute("stroke-dasharray", `0 ${tipStart.toFixed(4)} ${(fraction - tipStart).toFixed(4)} 2`);
        fiber.tip.style.opacity = fraction > 0 && fraction < 1 ? "1" : "0";
        const lit = fraction >= 0.999;
        if (lit !== fiber.lit) {
          fiber.lit = lit;
          fiber.connector.classList.toggle("is-lit", lit);
        }
      });
    };

    const goal = () => {
      const doc = document.documentElement;
      const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
      if (atBottom) return maxTarget;
      return Math.min(maxTarget, window.scrollY - rootTop + window.innerHeight * FILL_LINE);
    };

    const tick = (time: number) => {
      frame = 0;
      const target = goal();
      const dt = last ? Math.min(50, time - last) : 16;
      shown += (target - shown) * (1 - Math.exp(-dt / 90));
      if (Math.abs(target - shown) < 0.5) shown = target;
      last = time;
      paint();
      if (shown !== target) request();
      else last = 0;
    };

    const request = () => {
      if (animate && !frame) frame = requestAnimationFrame(tick);
    };

    const relayout = () => {
      if (!layoutQueued) layoutQueued = requestAnimationFrame(build);
    };

    build();
    window.addEventListener("resize", relayout, { passive: true });
    window.addEventListener("load", relayout);
    if (animate) window.addEventListener("scroll", request, { passive: true });
    document.fonts?.ready.then(relayout).catch(() => undefined);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(relayout) : null;
    observer?.observe(root);

    return () => {
      window.removeEventListener("resize", relayout);
      window.removeEventListener("load", relayout);
      window.removeEventListener("scroll", request);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (layoutQueued) cancelAnimationFrame(layoutQueued);
      svg.replaceChildren();
    };
  }, [rootRef, svgRef, animate]);
}
