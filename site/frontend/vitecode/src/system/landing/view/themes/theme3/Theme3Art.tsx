import styles from "./theme3.module.css";

/**
 * Ilustracoes tecnicas do theme3 (decorativas, aria-hidden). O movimento e todo em CSS
 * (`theme3.module.css`): a barreira global da landing congela tudo no mobile e com
 * movimento reduzido, deixando o desenho completo e parado.
 */

// ------------------------------------------------------------------ mapa de rede no fundo

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const NETWORK = (() => {
  const random = seeded(20261019);
  const nodes = Array.from({ length: 30 }, () => ({ x: Math.round(40 + random() * 1360), y: Math.round(30 + random() * 840) }));
  const links: string[] = [];
  nodes.forEach((node, index) => {
    const nearest = nodes
      .map((other, otherIndex) => ({ otherIndex, distance: Math.hypot(other.x - node.x, other.y - node.y) }))
      .filter((entry) => entry.otherIndex > index)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2);
    nearest.forEach(({ otherIndex }) => {
      const other = nodes[otherIndex];
      const bend = (random() - 0.5) * 120;
      links.push(`M${node.x} ${node.y}Q${(node.x + other.x) / 2 + bend} ${(node.y + other.y) / 2 - bend} ${other.x} ${other.y}`);
    });
  });
  return { nodes, links };
})();

export function NetworkBackdrop() {
  return (
    <svg className={styles.backdrop} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      {NETWORK.links.map((d, index) => <path key={index} d={d} className={styles.backdropLink} />)}
      {NETWORK.nodes.map((node, index) => (
        <circle
          key={index}
          cx={node.x}
          cy={node.y}
          r={index % 7 === 0 ? 6 : 3}
          className={index % 7 === 0 ? styles.backdropHub : styles.backdropNode}
          style={{ animationDelay: `${(index % 9) * 0.45}s` }}
        />
      ))}
    </svg>
  );
}

// ------------------------------------------------------------------ diagrama do fechamento

const PORT_TONES = ["green", "yellow", "blue", "pink", "green", "yellow"];
const LINKS = ["M168 190H198V224H220", "M304 178H330V112H352", "M304 256H330V296H352"];

export function NetworkDiagram() {
  return (
    <svg className={styles.diagram} viewBox="0 0 520 400" role="img" aria-label="Diagrama de topologia com cabo, splitter e cliente" focusable="false">
      {[80, 160, 240, 320].map((y) => <line key={y} x1="20" y1={y} x2="500" y2={y} className={styles.diagramGrid} />)}
      {[80, 160, 240, 320, 400, 480].map((x) => <line key={x} x1={x} y1="30" x2={x} y2="380" className={styles.diagramGrid} />)}
      <rect x="18" y="14" width="484" height="30" rx="3" className={styles.diagramToolbar} />
      <text x="31" y="33" className={styles.diagramToolbarText}>EDITOR DE TOPOLOGIA</text>
      <text x="399" y="33" className={styles.diagramMutedText}>REDE ÓPTICA</text>
      {LINKS.map((d, index) => <g key={d}><path d={d} className={styles.diagramCable} /><path d={d} className={styles.diagramSignal} pathLength={100} style={{ animationDelay: `${index * 0.6}s` }} /></g>)}
      {[{ x: 34, y: 150, label: "CABO 06 F" }, { x: 352, y: 72, label: "CABO 06 F" }].map(({ x, y, label }) => (
        <g key={x}>
          <rect x={x} y={y} width="134" height="88" rx="3" className={styles.diagramBox} />
          <text x={x + 12} y={y + 22} className={styles.diagramBoxTitle}>{label}</text>
          <text x={x + 12} y={y + 40} className={styles.diagramMutedText}>FIBRA ÓPTICA</text>
          {PORT_TONES.map((tone, i) => <g key={i}><circle cx={x - 5} cy={y + 13 + i * 12} r="4" className={`${styles.diagramPort} ${styles[`tone_${tone}`]}`} /><circle cx={x + 139} cy={y + 13 + i * 12} r="4" className={`${styles.diagramPort} ${styles[`tone_${tone}`]}`} /></g>)}
        </g>
      ))}
      <path d="M220 224L304 168V280Z" className={styles.diagramSplitter} />
      <circle cx="220" cy="224" r="5" className={`${styles.diagramNode} ${styles.tone_blue}`} />
      {Array.from({ length: 8 }, (_, i) => <circle key={i} cx="304" cy={178 + i * 12} r="4" className={`${styles.diagramPort} ${styles.tone_blue}`} />)}
      <text x="235" y="305" className={styles.diagramMutedText}>1×8 SPLITTER</text>
      <rect x="352" y="270" width="134" height="52" rx="7" className={styles.diagramClient} />
      <circle cx="352" cy="296" r="5" className={`${styles.diagramPort} ${styles.tone_blue}`} />
      <text x="368" y="291" className={styles.diagramMutedText}>TERMINAL ÓPTICO</text>
      <text x="368" y="308" className={styles.diagramBoxTitle}>CLIENTE</text>
    </svg>
  );
}
