import type { ComponentType, CSSProperties } from "react";
import styles from "./theme3.module.css";
import { branding, defaultLandingSchematicVariant, type LandingSchematicVariant } from "@/values/config/branding";
import { loadedLandingSegment } from "@/values/landing/landingData";
import { CitySchematic } from "./schematics/CitySchematic";
import { EnergySchematic } from "./schematics/EnergySchematic";
import { WaterSchematic } from "./schematics/WaterSchematic";

/**
 * Esquema de rede aerea de fibra do hero do theme3 (decorativo, aria-hidden).
 *
 * Postes com cruzeta, isoladores e estais; cabo em catenaria com mensageiro e espinamento;
 * POP com rack, caixa de emenda (CE), reserva tecnica, caixa de atendimento (CTO) e drop ate
 * a casa. O pulso de luz sai do POP e percorre o cabo; cada equipamento acende quando o pulso
 * passa por ele (atraso calculado pela posicao real no cabo), o pulso desce pelo drop e a janela
 * da casa acende. Tudo em CSS com o mesmo ciclo (`--t3-cycle`), sem JavaScript por quadro.
 */

type Point = [number, number];

const GROUND = 232;
const POLES = [170, 390, 610, 830, 1050];
const ATTACH = 80;
const SAG = 20;
/** Fracao do ciclo que o pulso leva para ir do POP ao ultimo poste (igual ao CSS). */
const TRUNK_SHARE = 0.55;
const SPANS_M = ["35 m", "38 m", "34 m", "36 m"];

const round = (value: number) => Math.round(value * 10) / 10;

function bezier(p0: Point, p1: Point, p2: Point, p3: Point, steps = 18): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  });
}

/** Vao entre dois postes: catenaria (cosh) com a flecha `SAG` no meio. */
function span(x0: number, x1: number, steps = 22): Point[] {
  const half = (x1 - x0) / 2;
  // a tal que a*(cosh(half/a)-1) = SAG (busca simples).
  let low = 1;
  let high = 100000;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (mid * (Math.cosh(half / mid) - 1) > SAG) low = mid; else high = mid;
  }
  const a = (low + high) / 2;
  const edge = a * Math.cosh(half / a);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const x = x0 + ((x1 - x0) * index) / steps;
    // Nos postes fica em ATTACH; no meio do vao desce SAG (no SVG, y cresce para baixo).
    return [x, ATTACH + (edge - a * Math.cosh((x - x0 - half) / a))];
  });
}

const toPath = (points: Point[]) => points.map(([x, y], index) => `${index ? "L" : "M"}${round(x)} ${round(y)}`).join("");

function lengths(points: Point[]) {
  const cumulative = [0];
  for (let i = 1; i < points.length; i += 1) {
    cumulative.push(cumulative[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return cumulative;
}

const GEOMETRY = (() => {
  const rise = bezier([84, 170], [96, 112], [132, ATTACH], [POLES[0], ATTACH]);
  const trunk: Point[] = [...rise];
  POLES.slice(1).forEach((x, index) => trunk.push(...span(POLES[index], x).slice(1)));
  const cumulative = lengths(trunk);
  const total = cumulative[cumulative.length - 1];
  /** Fracao do cabo (0-1) no ponto mais proximo de x. */
  const fractionAt = (x: number) => {
    let best = 0;
    trunk.forEach(([px], index) => { if (Math.abs(px - x) < Math.abs(trunk[best][0] - x)) best = index; });
    return cumulative[best] / total;
  };
  const yAt = (x: number) => trunk.reduce((near, point) => (Math.abs(point[0] - x) < Math.abs(near[0] - x) ? point : near))[1];
  const drop = bezier([848, 124], [862, 158], [890, 176], [918, 194]);
  return { trunk: toPath(trunk), drop: toPath(drop), fractionAt, yAt };
})();

const CE_X = 452;
const CTO_X = 830;
const RESERVE_X = 610;

/** Atraso (em fracao do ciclo) para o pulso chegar ao ponto x do cabo. */
const arrival = (x: number) => GEOMETRY.fractionAt(x) * TRUNK_SHARE * 0.96;
const delay = (fraction: number) => ({ animationDelay: `calc(var(--t3-cycle) * ${fraction.toFixed(3)})` }) as CSSProperties;

function Pole({ x, guy }: { x: number; guy?: "left" | "right" }) {
  return (
    <g className={styles.scPole}>
      <path d={`M${x - 2} 52H${x + 2}L${x + 3.2} ${GROUND}H${x - 3.2}Z`} />
      <rect x={x - 20} y={66} width={40} height={3.2} rx={1} />
      {[-15, -5, 5, 15].map((offset) => <circle key={offset} cx={x + offset} cy={63.5} r={2.2} className={styles.scInsulator} />)}
      <path d={`M${x - 3} ${ATTACH - 2}H${x + 3}`} className={styles.scClamp} />
      {guy && <path d={`M${x} 74L${guy === "left" ? x - 44 : x + 44} ${GROUND}`} className={styles.scGuy} />}
    </g>
  );
}

function FiberSchematic({ labels }: { labels: string[] }) {
  const ceY = GEOMETRY.yAt(CE_X);
  const reserveY = GEOMETRY.yAt(RESERVE_X);
  const ctoArrival = arrival(CTO_X);
  return (
    <svg className={styles.schematic} data-schematic="fiber" viewBox="0 0 1120 276" preserveAspectRatio="xMidYMax meet" aria-hidden focusable="false">
      <defs>
        <linearGradient id="t3-ground" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Solo */}
      <rect x="20" y={GROUND} width="1080" height="12" fill="url(#t3-ground)" className={styles.scGroundFill} />
      <line x1="20" y1={GROUND} x2="1100" y2={GROUND} className={styles.scGround} />

      {/* POP: predio com rack e LEDs */}
      <g className={styles.scBuilding}>
        <path d={`M30 ${GROUND}V160L58 146L106 160V${GROUND}`} />
        <rect x="44" y="172" width="34" height="52" rx="2" className={styles.scRack} />
        {[180, 192, 204, 216].map((y, index) => (
          <g key={y}>
            <line x1="48" y1={y} x2="66" y2={y} className={styles.scRackLine} />
            <circle cx="72" cy={y} r="1.8" className={styles.scLed} style={{ animationDelay: `${index * 0.35}s` }} />
          </g>
        ))}
        <rect x="86" y="196" width="12" height="36" className={styles.scDoor} />
      </g>

      {/* Postes */}
      {POLES.map((x, index) => (
        <Pole key={x} x={x} guy={index === 0 ? "left" : index === POLES.length - 1 ? "right" : undefined} />
      ))}

      {/* Cabo: mensageiro, cabo optico e espinamento */}
      <path d={GEOMETRY.trunk} className={styles.scMessenger} transform="translate(0 -2.5)" />
      <path d={GEOMETRY.trunk} className={styles.scCable} />
      <path d={GEOMETRY.trunk} className={styles.scLashing} />

      {/* Caixa de emenda (CE) pendurada no cabo */}
      <g className={styles.scDevice} style={delay(arrival(CE_X))}>
        <rect x={CE_X - 20} y={ceY + 3} width={40} height={13} rx={6.5} />
        <path d={`M${CE_X - 12} ${ceY + 3}V${ceY + 16}M${CE_X + 12} ${ceY + 3}V${ceY + 16}`} className={styles.scDeviceLine} />
      </g>

      {/* Reserva tecnica enrolada no poste */}
      <g className={styles.scReserve}>
        <ellipse cx={RESERVE_X + 16} cy={reserveY + 22} rx={11} ry={8} />
        <ellipse cx={RESERVE_X + 16} cy={reserveY + 22} rx={7} ry={5} />
        <path d={`M${RESERVE_X + 4} ${reserveY + 2}Q${RESERVE_X + 6} ${reserveY + 14} ${RESERVE_X + 9} ${reserveY + 17}`} />
      </g>

      {/* Caixa de atendimento (CTO) no poste */}
      <g className={styles.scDevice} style={delay(ctoArrival)}>
        <rect x={CTO_X + 5} y={94} width={26} height={30} rx={3} />
        {[0, 1, 2, 3].map((port) => <circle key={port} cx={CTO_X + 11 + port * 5} cy={118} r={1.5} className={styles.scPort} />)}
        <path d={`M${CTO_X + 3} ${ATTACH + 1}L${CTO_X + 12} 94`} className={styles.scDeviceLine} />
      </g>

      {/* Drop ate a casa */}
      <path d={GEOMETRY.drop} className={styles.scDrop} />

      {/* Casa do cliente */}
      <g className={styles.scHouse}>
        <path d={`M902 ${GROUND}V204L930 184L958 204V${GROUND}Z`} />
        <path d="M896 208L930 182L964 208" className={styles.scRoof} />
        <rect x="912" y="212" width="12" height="11" rx="1" className={styles.scWindow} style={delay(ctoArrival)} />
        <rect x="934" y="212" width="12" height="20" rx="1" className={styles.scDoorHouse} />
        <circle cx="918" cy="194" r="2.4" className={styles.scOnt} style={delay(ctoArrival)} />
      </g>

      {/* Pulso de luz: cauda + cabeca no cabo; depois no drop */}
      <path d={GEOMETRY.trunk} className={`${styles.scPulse} ${styles.scPulseTail}`} pathLength={100} />
      <path d={GEOMETRY.trunk} className={styles.scPulse} pathLength={100} />
      <path d={GEOMETRY.drop} className={`${styles.scPulse} ${styles.scPulseDrop} ${styles.scPulseTail}`} pathLength={100} style={delay(ctoArrival)} />
      <path d={GEOMETRY.drop} className={`${styles.scPulse} ${styles.scPulseDrop}`} pathLength={100} style={delay(ctoArrival)} />

      {/* Rotulos */}
      {labels.slice(0, 4).map((label, index) => {
        const [x, y] = ([[67, 138], [CE_X, ceY + 30], [CTO_X + 18, 138], [930, 172]] as Point[])[index];
        return <text key={label} x={x} y={y} className={styles.scLabel} textAnchor="middle">{label}</text>;
      })}

      {/* Cotas entre postes */}
      <g className={styles.scDimension}>
        <line x1={POLES[0]} y1="252" x2={POLES[POLES.length - 1]} y2="252" />
        {POLES.map((x) => <line key={x} x1={x} y1="246" x2={x} y2="258" />)}
        {POLES.slice(1).map((x, index) => (
          <text key={x} x={(POLES[index] + x) / 2} y="270" textAnchor="middle" className={styles.scLabel}>{SPANS_M[index]}</text>
        ))}
      </g>
    </svg>
  );
}

const SCHEMATIC_COMPONENTS: Record<LandingSchematicVariant, ComponentType<{ labels: string[] }>> = {
  fiber: FiberSchematic,
  energy: () => <EnergySchematic />,
  water: () => <WaterSchematic />,
  prefecture: () => <CitySchematic />,
};

/** Animacao do hero: cada tipo de landing tem o seu esquema (fibra, energia, agua, cidade). */
export function HeroSchematic({ labels, variant }: { labels: string[]; variant?: LandingSchematicVariant }) {
  // Segmento pelo dominio ou pela rota no dominio principal (ex.: /energy).
  const segments: Record<string, { schematic?: LandingSchematicVariant }> = branding.url_landing_types;
  const current = variant ?? (loadedLandingSegment ? segments[loadedLandingSegment]?.schematic : undefined) ?? defaultLandingSchematicVariant;
  const Schematic = SCHEMATIC_COMPONENTS[current];
  return <Schematic labels={labels} />;
}
