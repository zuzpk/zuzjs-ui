"use client";
import React, { memo, useId, useState } from "react";
import { ToothGlyph } from "./ToothGlyph";
import type { OdontogramTheme, ToothId, ToothShape } from "./types";

interface ToothViewProps {
  shape: ToothShape;
  selected: boolean;
  flagged: boolean;
  disabled: boolean;
  readOnly: boolean;
  showLabels: boolean;
  theme: OdontogramTheme;
  onToggle: (id: ToothId) => void;
}

/** One interactive tooth on the chart: glyph + hit area + label + a11y wiring. */
export const ToothView = memo(function ToothView({
  shape, selected, flagged, disabled, readOnly, showLabels, theme, onToggle,
}: ToothViewProps) {
  const uid = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const interactive = !disabled && !readOnly;

  return (
    <g
      id={`${uid}-tooth-${shape.id}`}
      data-tooth-id={shape.id}
      data-selected={selected}
      role="button"
      tabIndex={interactive ? 0 : -1}
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      aria-label={`${shape.id}, ${shape.name}`}
      onClick={() => interactive && onToggle(shape.id)}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (interactive && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onToggle(shape.id);
        }
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={{
        cursor: interactive ? "pointer" : "default",
        opacity: disabled ? theme.disabledOpacity : 1,
        outline: "none",
      }}
    >
      <title>{`${shape.id} · ${shape.name}`}</title>

      <g transform={shape.transform}>
        {/* generous invisible hit area */}
        <circle r={24} fill="transparent" />
        <ToothGlyph
          shape={shape}
          sw={shape.strokeScale}
          selected={selected}
          flagged={flagged}
          focused={focus}
          hovered={hover && interactive}
          theme={theme}
        />
      </g>

      {showLabels && (
        <text
          x={shape.labelX}
          y={shape.labelY}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          fontWeight={selected ? 600 : 400}
          fill={selected ? theme.labelSelected : theme.label}
          style={{ userSelect: "none", pointerEvents: "none" }}
        >
          {shape.label}
        </text>
      )}
    </g>
  );
});
