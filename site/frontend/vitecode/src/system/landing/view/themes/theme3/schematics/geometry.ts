import type { CSSProperties } from "react";

/** Geometria comum aos esquemas do hero do theme3 (coordenadas do viewBox 1120x276). */
export type Point = [number, number];

export const round = (value: number) => Math.round(value * 10) / 10;

export function bezier(p0: Point, p1: Point, p2: Point, p3: Point, steps = 18): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  });
}

/** Vao entre dois postes: catenaria (cosh) presa em `attach`, com a flecha `sag` no meio. */
export function span(x0: number, x1: number, attach: number, sag: number, steps = 22): Point[] {
  const half = (x1 - x0) / 2;
  // a tal que a*(cosh(half/a)-1) = sag (busca simples).
  let low = 1;
  let high = 100000;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (mid * (Math.cosh(half / mid) - 1) > sag) low = mid; else high = mid;
  }
  const a = (low + high) / 2;
  const edge = a * Math.cosh(half / a);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const x = x0 + ((x1 - x0) * index) / steps;
    // Nos postes fica em `attach`; no meio do vao desce `sag` (no SVG, y cresce para baixo).
    return [x, attach + (edge - a * Math.cosh((x - x0 - half) / a))];
  });
}

/** Cabo continuo passando por todos os postes. */
export const spans = (poles: number[], attach: number, sag: number): Point[] =>
  poles.slice(1).flatMap((x, index) => span(poles[index], x, attach, sag).slice(index ? 1 : 0));

export const toPath = (points: Point[]) => points.map(([x, y], index) => `${index ? "L" : "M"}${round(x)} ${round(y)}`).join("");

/** Comprimento acumulado do caminho e consultas por posicao. */
export function measure(points: Point[]) {
  const cumulative = [0];
  for (let i = 1; i < points.length; i += 1) {
    cumulative.push(cumulative[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = cumulative[cumulative.length - 1] || 1;
  const nearest = (x: number) => points.reduce((best, point, index) => (Math.abs(point[0] - x) < Math.abs(points[best][0] - x) ? index : best), 0);
  return {
    /** Fracao do caminho (0-1) no ponto mais proximo de x. */
    fractionAt: (x: number) => cumulative[nearest(x)] / total,
    /** Fracao do caminho (0-1) no indice do ponto. */
    fractionAtIndex: (index: number) => cumulative[index] / total,
    yAt: (x: number) => points[nearest(x)][1],
  };
}

/** Fracao do ciclo que o pulso leva para percorrer o caminho principal (igual ao CSS). */
export const TRUNK_SHARE = 0.55;

/** Atraso (fracao do ciclo) para o pulso chegar a uma fracao do caminho principal. */
export const arrivalOf = (fraction: number) => fraction * TRUNK_SHARE * 0.96;

export const delay = (fraction: number) => ({ animationDelay: `calc(var(--t3-cycle) * ${fraction.toFixed(3)})` }) as CSSProperties;
