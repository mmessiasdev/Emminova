import styles from "../theme3.module.css";
import { arrivalOf, bezier, delay, measure, spans, toPath, type Point } from "./geometry";
import { Dimension, Ground, Labels, Pulse, SchematicFrame } from "./parts";

/**
 * Rede aerea de distribuicao de energia (decorativo).
 *
 * Subestacao com transformador de potencia e portico; postes com cruzeta e tres fases de media
 * tensao (MT); chave fusivel; transformador de distribuicao no poste; rede de baixa tensao (BT)
 * e ramal de ligacao ate o medidor da casa. O pulso sai da subestacao pela MT, o transformador
 * acende, a energia segue pela BT e desce pelo ramal ate o medidor e a janela da casa.
 */

const GROUND = 232;
const POLES = [190, 405, 620, 835, 1050];
const MT = 60;
const BT = 104;
const FUSE_X = POLES[1];
const TRAFO_X = POLES[2];
const SERVICE_X = POLES[3];

const GEOMETRY = (() => {
  const rise = bezier([128, 96], [150, 70], [170, MT], [POLES[0], MT]);
  const mt: Point[] = [...rise, ...spans(POLES, MT, 16).slice(1)];
  const bt: Point[] = spans(POLES.slice(2), BT, 12);
  const service = bezier([SERVICE_X, BT + 2], [SERVICE_X + 20, BT + 40], [870, 160], [878, 186]);
  return { mt, bt, service, mtPath: toPath(mt), btPath: toPath(bt), servicePath: toPath(service), mtMeasure: measure(mt), btMeasure: measure(bt) };
})();

/** BT parte quando a MT chega ao transformador; o ramal parte quando a BT chega ao poste do ramal. */
const TRAFO_AT = arrivalOf(GEOMETRY.mtMeasure.fractionAt(TRAFO_X));
const BT_SHARE = 0.22;
const SERVICE_AT = TRAFO_AT + GEOMETRY.btMeasure.fractionAt(SERVICE_X) * BT_SHARE;
const FUSE_AT = arrivalOf(GEOMETRY.mtMeasure.fractionAt(FUSE_X));

function Pole({ x, guy }: { x: number; guy?: "left" | "right" }) {
  return (
    <g className={styles.scPole}>
      <path d={`M${x - 2} 44H${x + 2}L${x + 3.4} ${GROUND}H${x - 3.4}Z`} />
      {/* Cruzeta com tres isoladores de pino (fases A, B, C) */}
      <rect x={x - 26} y={MT + 6} width={52} height={3.4} rx={1} />
      {[-20, 0, 20].map((offset) => (
        <g key={offset}>
          <rect x={x + offset - 2} y={MT + 1} width={4} height={5} className={styles.scInsulatorBody} />
          <circle cx={x + offset} cy={MT} r={2.4} className={styles.scInsulator} />
        </g>
      ))}
      {/* Armacao secundaria (BT) */}
      <rect x={x + 3} y={BT - 6} width={3} height={18} rx={1} />
      {guy && <path d={`M${x} 76L${guy === "left" ? x - 44 : x + 44} ${GROUND}`} className={styles.scGuy} />}
    </g>
  );
}

export function EnergySchematic() {
  const fuseY = GEOMETRY.mtMeasure.yAt(FUSE_X);
  return (
    <SchematicFrame variant="energy">
      <Ground variant="energy" y={GROUND} />

      {/* Subestacao: cerca, transformador de potencia e portico de saida */}
      <g className={styles.scBuilding}>
        <path d={`M28 ${GROUND}V182H140V${GROUND}`} className={styles.scFence} />
        <rect x="42" y="176" width="48" height="56" rx="3" />
        {[50, 58, 66, 74, 82].map((x) => <line key={x} x1={x} y1="184" x2={x} y2="226" className={styles.scRackLine} />)}
        {[52, 66, 80].map((x, index) => (
          <g key={x}>
            <rect x={x - 2} y="160" width="4" height="16" className={styles.scInsulatorBody} />
            <circle cx={x} cy="158" r="2.6" className={styles.scLed} style={{ animationDelay: `${index * 0.35}s` }} />
          </g>
        ))}
        <path d={`M112 ${GROUND}V92M140 ${GROUND}V92M106 96H146M112 120L140 150M140 120L112 150`} className={styles.scGantry} />
        <path d="M66 158C80 120 104 100 128 96" className={styles.scDeviceLine} />
      </g>

      {POLES.map((x, index) => (
        <Pole key={x} x={x} guy={index === 0 ? "left" : index === POLES.length - 1 ? "right" : undefined} />
      ))}

      {/* Media tensao: tres fases (a frente mais forte) */}
      <path d={GEOMETRY.mtPath} className={styles.scPhase} transform="translate(0 -3)" />
      <path d={GEOMETRY.mtPath} className={styles.scPhase} transform="translate(0 3)" />
      <path d={GEOMETRY.mtPath} className={styles.scCable} />

      {/* Baixa tensao (multiplexado) a partir do transformador */}
      <path d={GEOMETRY.btPath} className={styles.scLowVoltage} />

      {/* Chave fusivel */}
      <g className={styles.scDevice} style={delay(FUSE_AT)}>
        <path d={`M${FUSE_X - 4} ${fuseY + 2}L${FUSE_X - 14} ${fuseY + 18}`} className={styles.scDeviceLine} />
        <rect x={FUSE_X - 22} y={fuseY + 16} width={10} height={22} rx={2} transform={`rotate(-18 ${FUSE_X - 17} ${fuseY + 27})`} />
      </g>

      {/* Transformador de distribuicao no poste */}
      <g className={styles.scDevice} style={delay(TRAFO_AT)}>
        <path d={`M${TRAFO_X + 12} ${MT + 4}V112M${TRAFO_X + 26} ${MT + 4}V112`} className={styles.scDeviceLine} />
        <rect x={TRAFO_X + 6} y={112} width={28} height={40} rx={6} />
        {[0, 1, 2].map((fin) => <line key={fin} x1={TRAFO_X + 12 + fin * 8} y1={118} x2={TRAFO_X + 12 + fin * 8} y2={146} className={styles.scDeviceLine} />)}
      </g>

      {/* Ramal de ligacao ate a casa */}
      <path d={GEOMETRY.servicePath} className={styles.scDrop} />

      {/* Casa com medidor */}
      <g className={styles.scHouse}>
        <path d={`M902 ${GROUND}V204L930 184L958 204V${GROUND}Z`} />
        <path d="M896 208L930 182L964 208" className={styles.scRoof} />
        <rect x="912" y="212" width="12" height="11" rx="1" className={styles.scWindow} style={delay(SERVICE_AT)} />
        <rect x="934" y="212" width="12" height="20" rx="1" className={styles.scDoorHouse} />
      </g>

      {/* Padrao de entrada: mureta com o medidor ao lado da casa */}
      <path d={`M872 ${GROUND}V186H884V${GROUND}`} className={styles.scGantry} />
      <rect x="870" y="194" width="16" height="18" rx="2" className={styles.scMeter} style={delay(SERVICE_AT)} />
      <path d="M886 204H902" className={styles.scDeviceLine} />

      <Pulse d={GEOMETRY.mtPath} />
      <Pulse d={GEOMETRY.btPath} kind="branch" at={TRAFO_AT} />
      <Pulse d={GEOMETRY.servicePath} kind="branch" at={SERVICE_AT} />

      <Labels points={[[84, 150], [FUSE_X - 28, fuseY + 54], [TRAFO_X + 20, 168], [900, 176]]} />
      <Dimension marks={POLES} texts={["40 m", "40 m", "40 m", "40 m"]} />
    </SchematicFrame>
  );
}
