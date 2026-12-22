/** The one palette every drawing shares. */
export const INK = {
  black: "#08070d",
  night: "#12111a",
  wall: "#1f1c31",
  wallLit: "#2c2946",
  plum: "#46406b",
  lilac: "#7d77a6",
  mist: "#b9b4d6",
  cream: "#f4ecd8",
  skin: "#dba17e",
  skinDark: "#9c6153",
  wood: "#74483c",
  woodDark: "#472d33",
  glow: "#8fe8dc",
  glowDark: "#357d85",
  red: "#e5493f",
  redDark: "#932c40",
  gold: "#ffcf5c",
  goldDark: "#b0702f",
};
export type Ink = keyof typeof INK;

/** Colour, left, top, width, height, in whole pixels of the drawing. */
export type Block = [ink: Ink, x: number, y: number, w: number, h: number];

/** A pixel ellipse centred on (cx, cy). */
export function disc(ink: Ink, cx: number, cy: number, rx: number, ry = rx): Block[] {
  return Array.from({ length: 2 * ry }, (_, i): Block => {
    const half = Math.round(rx * Math.sqrt(1 - ((i + 0.5 - ry) / ry) ** 2));
    return [ink, cx - half, cy - ry + i, 2 * half, 1];
  });
}

/** A shape whose left and right edges move in straight lines from its top row to its bottom row. */
export function slope(ink: Ink, y: number, h: number, top: [number, number], bottom: [number, number]): Block[] {
  return Array.from({ length: h }, (_, i): Block => {
    const at = (side: 0 | 1) => Math.round(top[side] + ((bottom[side] - top[side]) * i) / Math.max(h - 1, 1));
    return [ink, at(0), y + i, at(1) - at(0), 1];
  });
}

/** Small details typed as rows of letters; a dot is empty. */
export function sprite(x: number, y: number, inks: Record<string, Ink>, rows: string[]): Block[] {
  return rows.flatMap((row, dy) =>
    [...row].flatMap((letter, dx): Block[] => (inks[letter] ? [[inks[letter], x + dx, y + dy, 1, 1]] : [])),
  );
}

/** Decorative unless it is given a label. */
export function Pixels({ w, h, blocks, label }: { w: number; h: number; blocks: Block[]; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      style={{ display: "block", width: "100%", height: "auto" }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {blocks.map(([ink, x, y, width, height], i) => (
        <rect key={i} x={x} y={y} width={width} height={height} fill={INK[ink]} />
      ))}
    </svg>
  );
}
