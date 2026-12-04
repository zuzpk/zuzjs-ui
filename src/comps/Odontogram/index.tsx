"use client";
import React, { useCallback, useMemo, useState } from "react";
import { CX, CY, VIEWBOX_H, VIEWBOX_W } from "./layout";
import { DEFAULT_THEME } from "./theme";
import { getTooth, resolveToothId, TOOTH_SHAPES } from "./teeth";
import { ToothView } from "./ToothView";
import type { OdontogramProps, OdontogramTheme, ToothId, ToothRef } from "./types";

function toIdSet(list?: ToothRef[]): Set<ToothId> {
  const set = new Set<ToothId>();
  list?.forEach((ref) => {
    const id = resolveToothId(ref);
    if (id != null) set.add(id);
  });
  return set;
}

export default function Odontogram({
  value,
  defaultValue,
  onChange,
  onToothClick,
  multiple = true,
  flagged,
  disabledTeeth,
  readOnly = false,
  disabled = false,
  showLabels = true,
  toggle = true,
  theme: themeOverride,
  className,
  style,
}: OdontogramProps) {
  const theme = useMemo<OdontogramTheme>(
    () => ({ ...DEFAULT_THEME, ...themeOverride }),
    [themeOverride]
  );

  const [internal, setInternal] = useState<Set<ToothId>>(() => toIdSet(defaultValue));
  const isControlled = value !== undefined;
  const selected = useMemo(() => (isControlled ? toIdSet(value) : internal), [isControlled, value, internal]);
  const flaggedSet = useMemo(() => toIdSet(flagged), [flagged]);
  const disabledSet = useMemo(() => toIdSet(disabledTeeth), [disabledTeeth]);

  const handleToggle = useCallback(
    (id: ToothId) => {
      if ( toggle === true ){
        const willSelect = !selected.has(id);
        const next = new Set<ToothId>(multiple ? selected : []);
        if (willSelect) next.add(id);
        else next.delete(id);
  
        const ids = [...next].sort((a, b) => a - b);
        if (!isControlled) setInternal(next);
        onToothClick?.(getTooth(id)!, willSelect);
        onChange?.(ids, ids.map((i) => getTooth(i)!));
      }
      else onToothClick?.(getTooth(id)!, selected.has(id));
    },
    [selected, multiple, isControlled, toggle, onChange, onToothClick]
  );

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
      className={className}
      style={{ width: "100%", maxWidth: VIEWBOX_W, height: "auto", ...style }}
      role="group"
      aria-label="Odontogram"
    >
      <line x1={CX} y1={205} x2={CX} y2={385} stroke={theme.guide} strokeWidth={1} />
      <line x1={120} y1={CY} x2={300} y2={CY} stroke={theme.guide} strokeWidth={1} />

      {TOOTH_SHAPES.map((shape) => (
        <ToothView
          key={shape.id}
          shape={shape}
          selected={selected.has(shape.id)}
          flagged={flaggedSet.has(shape.id)}
          disabled={disabled || disabledSet.has(shape.id)}
          readOnly={readOnly}
          showLabels={showLabels}
          theme={theme}
          onToggle={handleToggle}
        />
      ))}
    </svg>
  );
}

// const SingleTooth = (id: ToothId) => {
  
//   const s = getToothShape(id);
  
//   if ( !s ) return null

//   return <svg viewBox={s.viewBox}>
//     <g transform={s.localTransform}>
//       <path d={s.d} fill="#fff" stroke="#6b7092" />
//       {s.fissures.map((d, i) => <path key={i} d={d} fill="none" stroke="#6b7092" />)}
//     </g>
//   </svg>

// }