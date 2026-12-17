import styles from "../theme3.module.css";
import { arrivalOf, delay, measure, toPath, type Point } from "./geometry";
import { Dimension, Ground, Labels, Pulse, SchematicFrame } from "./parts";

/**
 * Rede de abastecimento de agua em corte (decorativo).
 *
 * Reservatorio elevado com nivel de agua; adutora enterrada (vista em corte do solo) com a agua
 * correndo; registro com caixa de manobra na calcada; hidrante; ramal predial subindo ate o
 * hidrometro e a casa. A frente de agua sai do reservatorio, cada equipamento acende quando ela
 * passa e o ramal leva a agua ate o hidrometro e a torneira da casa.
 */

const SURFACE = 150;
const PIPE = 206;
const TANK_X = 72;
const VALVE_X = 360;
const HYDRANT_X = 610;
const SERVICE_X = 860;
const END_X = 1060;

const MAIN: Point[] = [
  [TANK_X, 104], [TANK_X, 140], [TANK_X, PIPE - 10], [TANK_X + 10, PIPE],
  ...Array.from({ length: 41 }, (_, index): Point => [TANK_X + 10 + ((END_X - TANK_X - 10) * index) / 40, PIPE]),
];
const MAIN_MEASURE = measure(MAIN);
const MAIN_PATH = toPath(MAIN);
const SERVICE_PATH = `M${SERVICE_X} ${PIPE}V${SURFACE - 4}H${SERVICE_X + 34}`;
const HYDRANT_PATH = `M${HYDRANT_X} ${PIPE}V${SURFACE - 8}`;

const VALVE_AT = arrivalOf(MAIN_MEASURE.fractionAt(VALVE_X));
const HYDRANT_AT = arrivalOf(MAIN_MEASURE.fractionAt(HYDRANT_X));
const SERVICE_AT = arrivalOf(MAIN_MEASURE.fractionAt(SERVICE_X));
/** O ramal leva ~18% do ciclo para subir (mesmo ritmo do pulso de derivacao). */
const HOME_AT = SERVICE_AT + 0.12;

export function WaterSchematic() {
  return (
    <SchematicFrame variant="water">
      {/* Corte do solo: superficie, camada de terra e vala da adutora */}
      <rect x="20" y={SURFACE} width="1080" height={236 - SURFACE} className={styles.scSoil} />
      <Ground variant="water" y={SURFACE} />
      <path d={`M${TANK_X + 30} ${PIPE - 14}H${END_X + 14}V${PIPE + 14}H${TANK_X + 30}`} className={styles.scTrench} />

      {/* Reservatorio elevado: torre, tanque e nivel de agua */}
      <g className={styles.scBuilding}>
        <path d={`M${TANK_X - 30} ${SURFACE}L${TANK_X - 20} 100M${TANK_X + 30} ${SURFACE}L${TANK_X + 20} 100M${TANK_X - 26} 130H${TANK_X + 26}M${TANK_X - 24} 118L${TANK_X + 26} ${SURFACE - 2}M${TANK_X + 24} 118L${TANK_X - 26} ${SURFACE - 2}`} className={styles.scGantry} />
        <rect x={TANK_X - 36} y="34" width="72" height="68" rx="8" />
        <rect x={TANK_X - 32} y="52" width="64" height="46" rx="5" className={styles.scWaterLevel} />
        <path d={`M${TANK_X - 32} 54q8 -4 16 0t16 0t16 0t16 0`} className={styles.scWaterWave} />
        <path d={`M${TANK_X - 40} 34H${TANK_X + 40}`} className={styles.scRoof} />
      </g>

      {/* Adutora: tubo (parede + interior) e agua correndo continuamente */}
      <path d={MAIN_PATH} className={styles.scPipeWall} />
      <path d={MAIN_PATH} className={styles.scPipeBore} />
      <path d={MAIN_PATH} className={styles.scFlow} />
      <path d={`M${END_X} ${PIPE - 8}V${PIPE + 8}`} className={styles.scPipeCap} />

      {/* Registro com caixa de manobra na calcada */}
      <g className={styles.scDevice} style={delay(VALVE_AT)}>
        <path d={`M${VALVE_X} ${PIPE - 8}V${SURFACE - 2}`} className={styles.scDeviceLine} />
        <path d={`M${VALVE_X - 12} ${PIPE - 9}L${VALVE_X + 12} ${PIPE + 9}V${PIPE - 9}L${VALVE_X - 12} ${PIPE + 9}Z`} className={styles.scValve} />
        <rect x={VALVE_X - 14} y={SURFACE - 6} width={28} height={8} rx={2} />
      </g>

      {/* Hidrante */}
      <path d={HYDRANT_PATH} className={styles.scPipeWall} />
      <path d={HYDRANT_PATH} className={styles.scPipeBore} />
      <g className={styles.scDevice} style={delay(HYDRANT_AT)}>
        <rect x={HYDRANT_X - 9} y={SURFACE - 36} width={18} height={30} rx={4} />
        <rect x={HYDRANT_X - 14} y={SURFACE - 26} width={28} height={7} rx={3} />
        <rect x={HYDRANT_X - 6} y={SURFACE - 44} width={12} height={10} rx={5} />
      </g>

      {/* Ramal predial ate o hidrometro */}
      <path d={SERVICE_PATH} className={styles.scPipeWall} />
      <path d={SERVICE_PATH} className={styles.scPipeBore} />
      <g className={styles.scDevice} style={delay(HOME_AT)}>
        <rect x={SERVICE_X + 10} y={SURFACE - 22} width={22} height={16} rx={3} />
        <circle cx={SERVICE_X + 21} cy={SURFACE - 14} r={4.2} className={styles.scDeviceLine} />
      </g>

      {/* Casa: a janela acende quando a agua chega */}
      <g className={styles.scHouse}>
        <path d={`M902 ${SURFACE}V122L930 102L958 122V${SURFACE}Z`} />
        <path d="M896 126L930 100L964 126" className={styles.scRoof} />
        <rect x="912" y="130" width="12" height="11" rx="1" className={styles.scWindow} style={delay(HOME_AT)} />
        <rect x="934" y="130" width="12" height="20" rx="1" className={styles.scDoorHouse} />
      </g>

      <Pulse d={MAIN_PATH} className={styles.scWaterFront} />
      <Pulse d={HYDRANT_PATH} kind="branch" at={HYDRANT_AT} className={styles.scWaterFront} />
      <Pulse d={SERVICE_PATH} kind="branch" at={SERVICE_AT} className={styles.scWaterFront} />

      <Labels points={[[TANK_X, 24], [VALVE_X, SURFACE - 14], [HYDRANT_X, SURFACE - 52], [930, 92]]} />
      <Dimension marks={[TANK_X, VALVE_X, HYDRANT_X, SERVICE_X, END_X]} texts={["DN 150", "DN 150", "DN 100", "DN 100"]} />
    </SchematicFrame>
  );
}
