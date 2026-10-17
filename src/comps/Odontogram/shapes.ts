import type { Arch, CompiledShape, Position, Pt, ShapeDef } from "./types";

/*  Local frame: origin = crown centre, −y = outward (buccal / labial),
    +x = mesial (towards the midline). Outlines are authored for the
    upper-right quadrant and mirrored for the other quadrants.            */

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Closed Catmull-Rom spline through the points, as a cubic-Bézier SVG path. */
export function smoothClosed(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${round2(pts[0][0])},${round2(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${round2(c1[0])},${round2(c1[1])} ${round2(c2[0])},${round2(c2[1])} ${round2(p2[0])},${round2(p2[1])}`;
  }
  return d + "Z";
}

const UPPER: Record<Position, ShapeDef> = {
  1: {
    pts: [[-15, -14], [-6, -15.5], [6, -15.5], [15, -14], [17.5, -4], [16, 7], [11, 14], [0, 15.5], [-11, 14], [-16, 7], [-17.5, -4]],
    fissures: [],
  },
  2: {
    pts: [[-12, -12], [-4, -14.5], [6, -14.5], [13.5, -11.5], [14.5, -1], [12, 9], [6, 14], [-3, 14.5], [-11, 12], [-14.5, 3], [-14.5, -5]],
    fissures: [],
  },
  3: {
    pts: [[1, -17], [8, -12], [13, -4], [14.5, 6], [9.5, 14], [0, 16.5], [-9, 14.5], [-14.5, 6], [-13.5, -4], [-8, -12]],
    fissures: [],
  },
  4: {
    pts: [[-13, -10.5], [-5, -13.5], [6, -13.5], [13.5, -10], [15.5, 0], [13, 10], [5, 13.5], [-6, 13.5], [-14, 10.5], [-16, 0]],
    fissures: ["M-9,0 Q0,-2 9,0", "M-5,-5 Q-3,-1 -4,0", "M5,5 Q3,1 4,0"],
  },
  5: {
    pts: [[-12, -10], [-4, -13], [6, -13.5], [13, -10], [14.5, 0], [12.5, 10], [4, 13.5], [-6, 13], [-13, 10], [-14.5, 0]],
    fissures: ["M-8,0 Q0,1 8,0", "M0,0 Q-1,-5 -3,-8", "M1,0 Q2,5 4,8"],
  },
  6: {
    pts: [[-12, -20], [0, -21.5], [13, -20], [21, -13], [23.5, 1], [21, 14], [11, 21], [-4, 21.5], [-16, 19.5], [-23, 10], [-24, -4], [-20, -14]],
    fissures: ["M0,-15 Q2,-7 0,-1 Q-2,7 -1,15", "M0,-1 Q-9,-4 -16,-1", "M0,-1 Q9,3 15,2", "M1,-8 Q8,-10 14,-8"],
  },
  7: {
    pts: [[-13, -18], [0, -19.5], [12, -18], [19, -10], [20.5, 2], [17, 13], [8, 19], [-4, 19.5], [-15, 16.5], [-20.5, 6], [-20.5, -6]],
    fissures: ["M0,-12 Q2,-4 0,1 Q-2,7 -2,13", "M0,1 Q-8,2 -14,-1", "M1,-4 Q8,-7 13,-5"],
  },
  8: {
    pts: [[-11, -15], [0, -16.5], [10, -15], [16, -8], [17.5, 2], [13, 12], [4, 16.5], [-6, 16], [-14, 10], [-17.5, 0], [-16.5, -8]],
    fissures: ["M0,-9 Q2,0 -1,9", "M0,0 Q7,1 11,-2", "M0,1 Q-6,-1 -11,2"],
  },
};

/** Lower incisors, canines and premolars are (slightly smaller) copies of the upper ones. */
const fromUpper = (p: Position, scale?: number): ShapeDef => ({ ...UPPER[p], scale });

export const SHAPES: Record<Arch, Record<Position, ShapeDef>> = {
  upper: UPPER,
  lower: {
    1: fromUpper(1, 0.86),
    2: fromUpper(2, 0.9),
    3: fromUpper(3, 0.95),
    4: fromUpper(4, 0.97),
    5: fromUpper(5),
    // lower molars are elongated along the arch with five-lobed outlines
    6: {
      pts: [[-17, -20], [-6, -21.5], [3, -21], [14, -21], [22, -16], [25.5, -3], [24.5, 9], [19, 17], [8, 20], [-4, 20.5], [-15, 20], [-23, 15], [-26, 3], [-24.5, -10]],
      fissures: ["M-19,0 Q-9,3 0,0 Q9,-3 19,0", "M-8,-15 Q-7,-6 -3,0", "M7,-15 Q4,-6 1,-1", "M-2,1 Q-4,9 -9,15", "M3,1 Q8,8 14,14"],
    },
    7: {
      pts: [[-14, -18], [-3, -19.5], [10, -19], [19, -14], [22, -2], [21, 10], [15, 18], [3, 19.5], [-9, 19], [-18, 14], [-22.5, 2], [-21.5, -9]],
      fissures: ["M-14,0 Q0,2 15,0", "M0,-13 Q1,-6 0,0 Q-1,7 0,13"],
    },
    8: {
      pts: [[-12, -16], [-2, -17.5], [9, -17], [17, -12], [19.5, 0], [17, 11], [10, 17], [0, 18], [-10, 16], [-16, 9], [-17.5, -2], [-16.5, -10]],
      fissures: ["M-9,0 Q0,2 11,0", "M1,-10 Q2,0 0,10"],
    },
  },
};

/** Global size of the crowns relative to the authored outlines. */
export const TOOTH_SCALE = 0.84;

const cache = new Map<string, CompiledShape>();

/** Compiled outline (path, size, scale) for a tooth type in the given arch. */
export function getShape(arch: Arch, position: Position): CompiledShape {
  const key = `${arch}-${position}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const def = SHAPES[arch][position];
  const xs = def.pts.map((p) => p[0]);
  const ys = def.pts.map((p) => p[1]);
  const scale = (def.scale ?? 1) * TOOTH_SCALE;
  const compiled: CompiledShape = {
    d: smoothClosed(def.pts),
    fissures: def.fissures,
    scale,
    width: (Math.max(...xs) - Math.min(...xs)) * scale,
    depth: (Math.max(...ys) - Math.min(...ys)) * scale,
    extent: {
      x: Math.max(...xs.map(Math.abs)),
      y: Math.max(...ys.map(Math.abs)),
    },
  };
  cache.set(key, compiled);
  return compiled;
}
