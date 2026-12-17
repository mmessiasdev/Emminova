import type { ReactNode } from "react";
import type { LandingSchematicVariant } from "@/values/config/branding";
import styles from "../theme3.module.css";
import { delay, type Point } from "./geometry";

/** Moldura SVG comum (decorativa, aria-hidden). */
export function SchematicFrame({ variant, children }: { variant: LandingSchematicVariant; children: ReactNode }) {
  return (
    <svg className={styles.schematic} data-schematic={variant} viewBox="0 0 1120 276" preserveAspectRatio="xMidYMax meet" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`t3-ground-${variant}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {children}
    </svg>
  );
}

export function Ground({ variant, y, from = 20, to = 1100, depth = 12 }: { variant: LandingSchematicVariant; y: number; from?: number; to?: number; depth?: number }) {
  return (
    <>
      <rect x={from} y={y} width={to - from} height={depth} fill={`url(#t3-ground-${variant})`} className={styles.scGroundFill} />
      <line x1={from} y1={y} x2={to} y2={y} className={styles.scGround} />
    </>
  );
}

/**
 * Pulso (cabeca + cauda) percorrendo `d`. `kind` escolhe o ritmo:
 * trunk = caminho principal; branch = derivacao curta que parte quando o pulso chega.
 */
export function Pulse({ d, kind = "trunk", at = 0, className = "" }: { d: string; kind?: "trunk" | "branch"; at?: number; className?: string }) {
  const extra = `${kind === "branch" ? styles.scPulseDrop : ""} ${className}`;
  const style = at ? delay(at) : undefined;
  return (
    <>
      <path d={d} className={`${styles.scPulse} ${styles.scPulseTail} ${extra}`} pathLength={100} style={style} />
      <path d={d} className={`${styles.scPulse} ${extra}`} pathLength={100} style={style} />
    </>
  );
}

export function Labels({ points }: { points: Point[] }) {
  return (
    <>
      {points.map(([x, y], index) => (
        <text key={`${x}-${y}`} x={x} y={y} className={styles.scLabel} textAnchor="middle">{String(index + 1).padStart(2, "0")}</text>
      ))}
    </>
  );
}

/** Cotas entre marcos (x) com os textos de cada trecho. */
export function Dimension({ marks, texts, y = 252 }: { marks: number[]; texts: string[]; y?: number }) {
  return (
    <g className={styles.scDimension}>
      <line x1={marks[0]} y1={y} x2={marks[marks.length - 1]} y2={y} />
      {marks.map((x) => <line key={x} x1={x} y1={y - 6} x2={x} y2={y + 6} />)}
      {marks.slice(1).map((x, index) => (
        <text key={x} x={(marks[index] + x) / 2} y={y + 18} textAnchor="middle" className={styles.scLabel}>{texts[index]}</text>
      ))}
    </g>
  );
}

// Modulos fixos de um QR Code estilizado (grade 9x9, fora dos tres localizadores).
const QR_MODULES: Point[] = [[4, 0], [4, 1], [3, 2], [5, 2], [4, 3], [0, 4], [2, 4], [4, 4], [6, 4], [8, 4], [3, 5], [5, 5], [7, 5], [4, 6], [6, 6], [8, 6], [5, 7], [7, 7], [4, 8], [6, 8], [8, 8]];

/**
 * Etiqueta com QR Code numa haste. Acende e e "lida" (linha de varredura) quando o pulso chega.
 * `x`,`y` = canto superior esquerdo da etiqueta; a haste desce ate `ground`.
 */
export function QrTag({ x, y, ground, at, size = 24 }: { x: number; y: number; ground: number; at: number; size?: number }) {
  const cell = size / 9;
  const finder = ([cx, cy]: Point) => (
    <g key={`${cx}-${cy}`}>
      <rect x={x + cx * cell} y={y + cy * cell} width={cell * 3} height={cell * 3} className={styles.scQrInk} />
      <rect x={x + (cx + 1) * cell} y={y + (cy + 1) * cell} width={cell} height={cell} className={styles.scQrPaper} />
    </g>
  );
  return (
    <g className={styles.scQr} style={delay(at)}>
      <line x1={x + size / 2} y1={y + size + 3} x2={x + size / 2} y2={ground} className={styles.scQrStake} />
      <rect x={x - 3} y={y - 3} width={size + 6} height={size + 6} rx={3} className={styles.scQrPlate} />
      {([[0, 0], [6, 0], [0, 6]] as Point[]).map(finder)}
      {QR_MODULES.map(([mx, my]) => <rect key={`${mx}-${my}`} x={x + mx * cell} y={y + my * cell} width={cell} height={cell} className={styles.scQrInk} />)}
      <rect x={x - 2} y={y} width={size + 4} height={1.6} className={styles.scQrScan} />
    </g>
  );
}
