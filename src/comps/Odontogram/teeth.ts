import { buildPlacedTeeth } from "./layout";
import { getShape, round2 } from "./shapes";
import type { PlacedTooth, Tooth, ToothId, ToothShape } from "./types";

const PLACED: readonly PlacedTooth[] = buildPlacedTeeth();

/** All 32 permanent teeth, in quadrant order (11…18, 21…28, 31…38, 41…48). */
export const TEETH: readonly Tooth[] = PLACED.map(
  ({ id, label, name, quadrant, position, type, arch }): Tooth => ({
    id, label, name, quadrant, position, type, arch,
  })
);

const BY_ID = new Map<number, Tooth>(TEETH.map((t) => [t.id, t]));
const PLACED_BY_ID = new Map<number, PlacedTooth>(PLACED.map((t) => [t.id, t]));

const normalise = (s: string) =>
  s.trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
const BY_NAME = new Map<string, Tooth>(TEETH.map((t) => [normalise(t.name), t]));

/**
 * Resolve an id (18), label ("18") or name ("Upper right third molar") to a
 * tooth id. Returns null when nothing matches.
 */
export function resolveToothId(input: unknown, seen?: Set<object>): ToothId | null {
  if (input == null) return null;
  if (typeof input === "number") return BY_ID.has(input) ? (input as ToothId) : null;
  if (typeof input === "object" && "id" in (input as object)) {
    const visited = seen ?? new Set<object>();
    if (visited.has(input as object)) return null;
    visited.add(input as object);
    return resolveToothId((input as { id: unknown }).id, visited);
  }
  const s = normalise(String(input));
  if (/^\d+$/.test(s)) return BY_ID.has(Number(s)) ? (Number(s) as ToothId) : null;
  return BY_NAME.get(s)?.id ?? null;
}

export function getTooth(input: unknown): Tooth | null {
  const id = resolveToothId(input);
  return id == null ? null : BY_ID.get(id) ?? null;
}

const PAD = 3;
const SHAPE_CACHE = new Map<ToothId, ToothShape>();

/**
 * Everything needed to draw a single tooth: outline path, fissures, size,
 * placement transform on the chart and a standalone viewBox.
 * Accepts an id, label or name; returns null if it doesn't match a tooth.
 *
 *   const s = getToothShape(46);
 *   <svg viewBox={s.viewBox}><g transform={s.localTransform}><path d={s.d} /></g></svg>
 */
export function getToothShape(input: unknown): ToothShape | null {
  const id = resolveToothId(input);
  if (id == null) return null;

  const cached = SHAPE_CACHE.get(id);
  if (cached) return cached;

  const t = PLACED_BY_ID.get(id)!;
  const c = getShape(t.arch, t.position);
  const hx = Math.ceil(c.extent.x + PAD);
  const hy = Math.ceil(c.extent.y + PAD);
  const r = Math.ceil(Math.hypot(c.extent.x, c.extent.y) + PAD);

  const shape: ToothShape = {
    id: t.id,
    label: t.label,
    name: t.name,
    quadrant: t.quadrant,
    position: t.position,
    type: t.type,
    arch: t.arch,
    d: c.d,
    fissures: c.fissures,
    width: round2(c.width),
    depth: round2(c.depth),
    scale: c.scale,
    strokeScale: 1 / c.scale,
    x: round2(t.x),
    y: round2(t.y),
    rotation: round2(t.rotation),
    sx: t.sx,
    sy: t.sy,
    transform: `translate(${round2(t.x)} ${round2(t.y)}) rotate(${round2(t.rotation)}) scale(${t.sx * c.scale} ${t.sy * c.scale})`,
    localTransform: `scale(${t.sx} ${t.sy})`,
    viewBox: `${-hx} ${-hy} ${2 * hx} ${2 * hy}`,
    rotatedTransform: `rotate(${round2(t.rotation)}) scale(${t.sx} ${t.sy})`,
    rotatedViewBox: `${-r} ${-r} ${2 * r} ${2 * r}`,
    labelX: round2(t.labelX),
    labelY: round2(t.labelY),
  };
  SHAPE_CACHE.set(id, shape);
  return shape;
}

/** Shapes for all 32 teeth. */
export const TOOTH_SHAPES: readonly ToothShape[] = TEETH.map((t) => getToothShape(t.id)!);