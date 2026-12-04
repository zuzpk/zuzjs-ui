import React from "react";
import { DEFAULT_THEME } from "./theme";
import { getToothShape } from "./teeth";
import type { OdontogramTheme, ToothIconProps, ToothShape } from "./types";

interface ToothGlyphProps {
  shape: Pick<ToothShape, "d" | "fissures">;
  /** Stroke-width multiplier: `shape.strokeScale` inside the chart transform, 1 for standalone. */
  sw: number;
  selected: boolean;
  flagged: boolean;
  focused?: boolean;
  hovered?: boolean;
  theme: OdontogramTheme;
}

/** The drawn tooth (outline, fissures, flag halo, focus ring) in local coordinates. */
export function ToothGlyph({ shape, sw, selected, flagged, focused, hovered, theme }: ToothGlyphProps) {
  const fill = selected ? theme.selectedFill : hovered ? theme.hoverFill : theme.fill;
  const stroke = selected ? theme.selectedStroke : theme.stroke;

  return (
    <>
      {focused && (
        <path d={shape.d} transform="scale(1.2)" fill="none" stroke={theme.focusRing} strokeWidth={2 * sw} />
      )}
      {flagged && (
        <path
          d={shape.d}
          transform="scale(1.2)"
          fill="none"
          stroke={theme.flagStroke}
          strokeWidth={1.2 * sw}
          strokeDasharray={`${3 * sw} ${2.5 * sw}`}
        />
      )}
      <path
        d={shape.d}
        fill={fill}
        stroke={stroke}
        strokeWidth={(selected ? 1.6 : 1.1) * sw}
        strokeLinejoin="round"
        style={{ transition: "fill 120ms, stroke 120ms" }}
      />
      {shape.fissures.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={stroke}
          strokeWidth={0.9 * sw}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </>
  );
}

/** A single tooth drawn on its own, e.g. for legends, lists or tooltips. */
export function ToothIcon({ tooth, size = 40, selected = false, flagged = false, keepRotation = false, theme, className, style }: ToothIconProps) {
  const shape = getToothShape(tooth);
  if (!shape) return null;
  const merged = { ...DEFAULT_THEME, ...theme };
  const rawViewBox = keepRotation ? shape.rotatedViewBox : shape.viewBox;
  const parts = rawViewBox.split(" ").map(Number);
  const viewBox = parts.length === 4 && parts.every((n) => Number.isFinite(n))
    ? (() => {
        const [vx, vy, vw, vh] = parts;
        const padX = Math.ceil(vw * 0.12) + 2;
        const padY = Math.ceil(vh * 0.12) + 2;
        return `${vx - padX} ${vy - padY} ${vw + padX * 2} ${vh + padY * 2}`;
      })()
    : rawViewBox;
  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      className={className}
      style={style}
      role="img"
      aria-label={`${shape.id}, ${shape.name}`}
    >
      <g transform={keepRotation ? shape.rotatedTransform : shape.localTransform}>
        <ToothGlyph shape={shape} sw={1} selected={selected} flagged={flagged} theme={merged} />
      </g>
    </svg>
  );
}