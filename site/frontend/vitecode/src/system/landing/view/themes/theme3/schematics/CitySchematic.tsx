import type { LandingSchematicVariant } from "@/values/config/branding";
import styles from "../theme3.module.css";
import { arrivalOf, bezier, delay, measure, toPath, type Point } from "./geometry";
import { Ground, Labels, Pulse, QrTag, SchematicFrame } from "./parts";

const VARIANT: LandingSchematicVariant = "prefecture";

/**
 * Ativos da cidade interligados por QR Code (decorativo).
 *
 * Monumento, praca, escola, iluminacao publica e ponto de onibus, cada um com uma etiqueta de
 * QR Code ao lado. Um relato percorre as etiquetas (cada uma e "lida" quando ele passa) e chega
 * a prefeitura, que acende ao receber.
 */

const GROUND = 232;
const QR = 24;
const QR_Y = 176;
/** x do canto esquerdo de cada etiqueta (monumento, praca, escola, iluminacao, ponto de onibus). */
const TAGS = [118, 300, 516, 664, 852];
const HUB: Point = [990, 104];

const LINK = (() => {
  const anchors: Point[] = [...TAGS.map((x): Point => [x + QR / 2, QR_Y - 4]), HUB];
  const points: Point[] = [anchors[0]];
  const starts = [0];
  anchors.slice(1).forEach((end, index) => {
    const start = anchors[index];
    const lift = Math.min(start[1], end[1]) - 46;
    points.push(...bezier(start, [start[0] + 30, lift], [end[0] - 30, lift], end).slice(1));
    starts.push(points.length - 1);
  });
  const metrics = measure(points);
  return { path: toPath(points), at: starts.map((index) => arrivalOf(metrics.fractionAtIndex(index))) };
})();

export function CitySchematic() {
  const [, , , lampAt] = LINK.at;
  const hubAt = LINK.at[LINK.at.length - 1];
  return (
    <SchematicFrame variant={VARIANT}>
      <Ground variant={VARIANT} y={GROUND} />

      {/* Monumento: obelisco sobre pedestal */}
      <g className={styles.scBuilding}>
        <path d={`M62 ${GROUND}V218H112V${GROUND}M68 218V204H106V218`} />
        <path d="M78 204L82 96L87 84L92 96L96 204Z" />
      </g>

      {/* Praca: arvore e banco */}
      <g className={styles.scTree}>
        <path d={`M262 ${GROUND}V178`} className={styles.scTrunk} />
        <circle cx="262" cy="160" r="26" />
        <circle cx="244" cy="172" r="15" />
        <circle cx="281" cy="172" r="16" />
      </g>
      <path d={`M214 214H246M214 222H246M218 214V${GROUND}M242 222V${GROUND}`} className={styles.scBench} />

      {/* Escola com bandeira */}
      <g className={styles.scBuilding}>
        <path d={`M392 ${GROUND}V174L446 146L500 174V${GROUND}Z`} />
        <rect x="438" y="204" width="16" height="28" className={styles.scDoorHouse} />
        {[404, 476].map((x) => <rect key={x} x={x} y="186" width="14" height="12" rx="1" className={styles.scDoorHouse} />)}
        <path d="M446 146V112" className={styles.scDeviceLine} />
        <path d="M446 112H466L460 119L466 126H446Z" className={styles.scFlag} />
      </g>

      {/* Iluminacao publica: a lampada acende quando o relato passa */}
      <g className={styles.scPole}>
        <path d={`M624 ${GROUND}H632L630 96H626Z`} />
      </g>
      <path d="M628 98C628 80 640 74 654 76" className={styles.scDeviceLine} />
      <path d="M646 74H662L658 82H650Z" className={styles.scLamp} style={delay(lampAt)} />

      {/* Ponto de onibus */}
      <g className={styles.scBuilding}>
        <path d={`M752 ${GROUND}V170M836 ${GROUND}V170M744 170H844`} className={styles.scGantry} />
        <rect x="760" y="176" width="40" height="30" rx="2" className={styles.scDoorHouse} />
        <path d={`M766 216H830M770 216V${GROUND}M826 216V${GROUND}`} className={styles.scBench} />
      </g>

      {/* Prefeitura: colunas, frontao e cupula; recebe os relatos */}
      <g className={styles.scBuilding}>
        <path d={`M924 ${GROUND}V160H1056V${GROUND}Z`} />
        <path d="M916 160L990 128L1064 160Z" />
        <path d="M972 128A18 18 0 0 1 1008 128" />
        {[938, 962, 1018, 1042].map((x) => <rect key={x} x={x - 3} y="166" width="6" height="52" className={styles.scDoorHouse} />)}
        <rect x="980" y="196" width="20" height="36" className={styles.scDoorHouse} />
        <rect x="982" y="170" width="16" height="14" rx="1" className={styles.scWindow} style={delay(hubAt)} />
        <path d={`M990 110V${HUB[1]}`} className={styles.scDeviceLine} />
      </g>

      {/* Ligacoes entre as etiquetas e a prefeitura */}
      <path d={LINK.path} className={styles.scLink} />

      {TAGS.map((x, index) => <QrTag key={x} x={x} y={QR_Y} ground={GROUND} at={LINK.at[index]} size={QR} />)}

      <Pulse d={LINK.path} />

      <Labels points={[[87, 72], [262, 124], [446, 100], [640, 64], [794, 158], [990, 92]]} />
    </SchematicFrame>
  );
}
