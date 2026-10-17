import type React from "react";

export type ToothId =
  | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18
  | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28
  | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38
  | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48;

/** A tooth can be referenced by id (18), label ("18") or name ("Upper right third molar"). */
export type ToothRef = ToothId | `${ToothId}` | (string & {});

export type Arch = "upper" | "lower";
export type ToothType = "incisor" | "canine" | "premolar" | "molar";
export type Quadrant = 1 | 2 | 3 | 4;
export type Position = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Pt = [number, number];

export interface Tooth {
  id: ToothId;
  /** Text shown on the chart (FDI number). */
  label: string;
  /** e.g. "Upper right third molar" */
  name: string;
  quadrant: Quadrant;
  /** 1 = central incisor … 8 = third molar */
  position: Position;
  type: ToothType;
  arch: Arch;
}

/** A tooth with its placement on the chart (internal). */
export interface PlacedTooth extends Tooth {
  x: number;
  y: number;
  rotation: number;
  sx: 1 | -1;
  sy: 1 | -1;
  scale: number;
  labelX: number;
  labelY: number;
}

/** Authoring format of an outline (local, unscaled coordinates). */
export interface ShapeDef {
  pts: Pt[];
  fissures: string[];
  scale?: number;
}

export interface CompiledShape {
  d: string;
  fissures: string[];
  scale: number;
  /** size along the arch (scaled) */
  width: number;
  /** buccal ↔ lingual size (scaled) */
  depth: number;
  /** unscaled half extents, used for standalone viewBoxes */
  extent: { x: number; y: number };
}

/** Everything needed to draw a single tooth, returned by `getToothShape`. */
export interface ToothShape extends Tooth {
  /** Outline path in the tooth's local, unscaled coordinates (origin = crown centre). */
  d: string;
  /** Occlusal fissure paths, same coordinates as `d`. */
  fissures: string[];
  width: number;
  depth: number;
  /** Scale applied to the local coordinates on the chart. */
  scale: number;
  /** `1 / scale` – multiply stroke widths by this when drawing inside `transform`. */
  strokeScale: number;
  /** Placement on the chart (viewBox 0 0 420 600). */
  x: number;
  y: number;
  rotation: number;
  sx: 1 | -1;
  sy: 1 | -1;
  /** Full SVG transform that places the local shape on the chart. */
  transform: string;
  /** Mirror transform for drawing the tooth on its own (use with `viewBox`). */
  localTransform: string;
  /** Symmetric viewBox that frames the crown on its own (unrotated). */
  viewBox: string;
  /** Like `localTransform`, but keeps the tooth's angle from the chart. */
  rotatedTransform: string;
  /** Square viewBox big enough for the tooth at its chart angle. */
  rotatedViewBox: string;
  labelX: number;
  labelY: number;
}

export interface OdontogramTheme {
  stroke: string;
  fill: string;
  hoverFill: string;
  selectedFill: string;
  selectedStroke: string;
  flagStroke: string;
  focusRing: string;
  label: string;
  labelSelected: string;
  guide: string;
  disabledOpacity: number;
}

export interface OdontogramProps {
  /** Controlled selection (ids, labels or names). */
  value?: ToothRef[];
  /** Initial selection when uncontrolled. */
  defaultValue?: ToothRef[];
  /** Fired with the sorted selected ids and the full tooth objects. */
  onChange?: (ids: ToothId[], teeth: Tooth[]) => void;
  /** Fired on every click with the tooth and whether it is now selected. */
  onToothClick?: (tooth: Tooth, selected: boolean) => void;
  /** Allow selecting more than one tooth (default true). */
  multiple?: boolean;
  /** Toggle selected on/off (default true). */
  toggle?: boolean;
  /** Teeth drawn with a dashed halo. */
  flagged?: ToothRef[];
  /** Teeth that cannot be toggled (e.g. missing teeth). */
  disabledTeeth?: ToothRef[];
  readOnly?: boolean;
  disabled?: boolean;
  showLabels?: boolean;
  theme?: Partial<OdontogramTheme>;
  className?: string;
  style?: React.CSSProperties;
}

export interface ToothIconProps {
  /** id, label or name of the tooth to draw */
  tooth: ToothRef;
  size?: number | string;
  selected?: boolean;
  flagged?: boolean;
  /** Keep the tooth's rotation from the chart instead of drawing it upright (default false). */
  keepRotation?: boolean;
  theme?: Partial<OdontogramTheme>;
  className?: string;
  style?: React.CSSProperties;
}