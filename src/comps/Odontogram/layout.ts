import { getShape } from "./shapes";
import type { Arch, CompiledShape, PlacedTooth, Position, Pt, Quadrant, ToothId, ToothType } from "./types";

export const CX = 210; // midline
export const CY = 295; // occlusal plane (between the arches)
export const VIEWBOX_W = 420;
export const VIEWBOX_H = 600;

const GAP = 1.5;
const LABEL_OFFSET = 28;

/** Centre-line of the upper-right half arch, from the midline to the last molar. */
const CENTERLINE: Pt[] = [
  [210, 81], [184, 82], [160, 87], [138, 102], [120, 125],
  [107, 155], [98, 190], [93, 226], [91, 262], [91, 300], [91, 330],
];

/** Dense polyline + cumulative lengths of the Catmull-Rom centre-line. */
const arc = (() => {
  const pts: Pt[] = [];
  const n = CENTERLINE.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = CENTERLINE[Math.max(i - 1, 0)];
    const p1 = CENTERLINE[i];
    const p2 = CENTERLINE[i + 1];
    const p3 = CENTERLINE[Math.min(i + 2, n - 1)];
    for (let k = 0; k < 40; k++) {
      const u = k / 40;
      const u2 = u * u;
      const u3 = u2 * u;
      const c = (a: number, b: number, c_: number, d: number) =>
        0.5 * (2 * b + (-a + c_) * u + (2 * a - 5 * b + 4 * c_ - d) * u2 + (-a + 3 * b - 3 * c_ + d) * u3);
      pts.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  pts.push(CENTERLINE[n - 1]);
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return { pts, cum };
})();

function pointAtLength(s: number): Pt {
  const { pts, cum } = arc;
  if (s <= 0) return pts[0];
  if (s >= cum[cum.length - 1]) return pts[pts.length - 1];
  let i = 1;
  while (cum[i] < s) i++;
  const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
  return [
    pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
    pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
  ];
}

interface Slot {
  x: number;
  y: number;
  theta: number;
  nx: number;
  ny: number;
  shape: CompiledShape;
}

const POSITIONS: readonly Position[] = [1, 2, 3, 4, 5, 6, 7, 8];

/** Positions for one arch in the upper-right-quadrant frame, spaced by real tooth widths. */
function layoutArch(arch: Arch): Record<Position, Slot> {
  const out = {} as Record<Position, Slot>;
  let cursor = 0;
  for (const p of POSITIONS) {
    const shape = getShape(arch, p);
    const start = pointAtLength(cursor);
    const end = pointAtLength(cursor + shape.width);
    const mid = pointAtLength(cursor + shape.width / 2);
    // mesial direction points back towards the midline
    const theta = Math.atan2(start[1] - end[1], start[0] - end[0]);
    out[p] = { x: mid[0], y: mid[1], theta, nx: Math.sin(theta), ny: -Math.cos(theta), shape };
    cursor += shape.width + GAP;
  }
  return out;
}

const QUADRANT_NAMES: Record<Quadrant, string> = {
  1: "Upper right",
  2: "Upper left",
  3: "Lower left",
  4: "Lower right",
};

const POSITION_INFO: Record<Position, { type: ToothType; name: string }> = {
  1: { type: "incisor", name: "central incisor" },
  2: { type: "incisor", name: "lateral incisor" },
  3: { type: "canine", name: "canine" },
  4: { type: "premolar", name: "first premolar" },
  5: { type: "premolar", name: "second premolar" },
  6: { type: "molar", name: "first molar" },
  7: { type: "molar", name: "second molar" },
  8: { type: "molar", name: "third molar" },
};

/** All 32 teeth with their placement on the chart. */
export function buildPlacedTeeth(): PlacedTooth[] {
  const layouts = { upper: layoutArch("upper"), lower: layoutArch("lower") };
  const result: PlacedTooth[] = [];

  for (const quadrant of [1, 2, 3, 4] as const) {
    const arch: Arch = quadrant <= 2 ? "upper" : "lower";
    const sx: 1 | -1 = quadrant === 2 || quadrant === 3 ? -1 : 1;
    const sy: 1 | -1 = quadrant >= 3 ? -1 : 1;
    const mirrorX = (x: number) => (sx === -1 ? 2 * CX - x : x);
    const mirrorY = (y: number) => (sy === -1 ? 2 * CY - y : y);

    for (const p of POSITIONS) {
      const slot = layouts[arch][p];
      const id = (quadrant * 10 + p) as ToothId;
      const info = POSITION_INFO[p];
      const reach = slot.shape.depth / 2 + LABEL_OFFSET;

      result.push({
        id,
        label: String(id),
        name: `${QUADRANT_NAMES[quadrant]} ${info.name}`,
        quadrant,
        position: p,
        type: info.type,
        arch,
        x: mirrorX(slot.x),
        y: mirrorY(slot.y),
        rotation: ((slot.theta * 180) / Math.PI) * sx * sy,
        sx,
        sy,
        scale: slot.shape.scale,
        labelX: mirrorX(slot.x + slot.nx * reach),
        labelY: mirrorY(slot.y + slot.ny * reach),
      });
    }
  }
  return result;
}
