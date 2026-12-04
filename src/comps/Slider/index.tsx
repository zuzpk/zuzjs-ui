"use client";
import { InputEventHandler, MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { useBase } from "../../hooks";
import { POSITION, SLIDER } from "../../types/enums";
import Box from "../Box";
import Input from "../Input";
import Span from "../Span";
import ToolTip from "../Tooltip";
import { ToolTipController } from "../Tooltip/types";
import { SliderProps } from "./types";

/**
 * Slider component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Slider value={50} onChange={(val) => console.log(val)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Slider value={50} min={0} max={100} step={5} onChange={(val) => console.log(val)} />
 * ```
 * @param value - Current value
 * @param min - min prop
 * @param max - max prop
 * @param step - step prop
 * @param onChange - Callback function triggered when value changes
 */
const Slider = ({
    ref, 
    ...props
} : SliderProps) => {

    const { 
        type, 
        value: _value = 0, 
        min : _min, 
        max : _max, 
        step : _step, 
        onChange,
        showGhostBar,
        showKnobOnHover,
        showToolTip,
        roundValue,
        formatValue,
        ...pops } = props;
    const {
        className,
        style,
        rest
    } = useBase(pops)

    const min = _min ?? 0;
    const max = _max ?? 1;
    const step = _step ?? 0.01;

    const input = useRef<HTMLInputElement>(null)
    const slider = useRef<HTMLDivElement>(null)
    const knob = useRef<HTMLDivElement>(null)
    const ghost = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null)
    const tooltipTextRef = useRef<HTMLSpanElement>(null);
    const tooltip = useRef<ToolTipController>(null)

    const setComposedRef = useCallback((node: HTMLDivElement | null) => {
        slider.current = node;
        if (!ref) return;
        if (typeof ref === "function") {
            ref(node as any);
        } else {
            (ref as MutableRefObject<any>).current = node;
        }
    }, [ref]);

    const percent = useCallback((val: number, lo: number, hi: number): number => {
        if (hi === lo) return 0;
        const pct = ((val - lo) / (hi - lo)) * 100;
        return Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
    }, []);

    const [isDragging, setIsDragging] = useState(false);

    const setTooltipValue = useCallback((v: number | string) => {
        const displayValue = formatValue 
            ? formatValue(+v) 
            : (roundValue ? (+v).toFixed(2) : Math.round(+v));
        if ( tooltipTextRef.current ) {
            tooltipTextRef.current.textContent = String(displayValue);
        }
    }, [formatValue, roundValue]);

    const handleInput : InputEventHandler<HTMLInputElement> = (e) => {
        if (slider.current) {
            const nextVal = parseFloat(e.currentTarget.value);
            setTooltipValue(nextVal)
            const percentage = percent(nextVal, min, max)
            slider.current.style.setProperty(`--value`, `${percentage}`);
            slider.current.setAttribute(`data-value`, `${nextVal}`);
            onChange && onChange(roundValue ? +nextVal.toFixed(2): nextVal);
        }
    }

    const handleMouseMoveTrack = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!slider.current) return;
        
        const rect = slider.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const x = e.clientX - rect.left;
        const mousePercent = Math.max(0, Math.min(100, (x / rect.width) * 100));
        
        // 1. Fixed Tooltip Value (Actual value, not percent!)
        if (showToolTip && tooltipTextRef.current) {
            const currentVal = input.current ? +input.current.value : _value;
            setTooltipValue(currentVal); 
        }

        // 2. Ghost Bar Logic
        if (showGhostBar) {
            const currentPercent = percent(input.current ? +input.current.value : _value, min, max);
            const start = Math.min(currentPercent, mousePercent);
            const width = Math.abs(mousePercent - currentPercent);
            slider.current.style.setProperty('--ghost-start', `${start}`);
            slider.current.style.setProperty('--ghost-width', `${width}`);
        }
    };

    useEffect(() => {
        if (!isDragging || typeof window === "undefined") return;
        const stopDragging = () => setIsDragging(false);
        window.addEventListener("pointerup", stopDragging);
        window.addEventListener("pointercancel", stopDragging);
        window.addEventListener("mouseup", stopDragging);
        return () => {
            window.removeEventListener("pointerup", stopDragging);
            window.removeEventListener("pointercancel", stopDragging);
            window.removeEventListener("mouseup", stopDragging);
        };
    }, [isDragging]);

    useEffect(() => {
        const clampedVal = Number.isFinite(_value) ? _value : min;
        if (input.current && parseFloat(input.current.value) !== clampedVal) {
            input.current.value = String(clampedVal);
        }
        const percentage = percent(clampedVal, min, max);
        slider.current?.style.setProperty(`--value`, `${percentage}`);
        slider.current?.setAttribute(`data-value`, `${clampedVal}`);
        setTooltipValue(clampedVal);
    }, [_value, min, max, percent, setTooltipValue]);

    const {
        disabled,
        readOnly,
        name,
        id,
        onMouseMove: externalOnMouseMove,
        onPointerDown: externalOnPointerDown,
        onPointerUp: externalOnPointerUp,
        onMouseDown: externalOnMouseDown,
        onMouseUp: externalOnMouseUp,
        ...remainingRest
    } = rest as Record<string, any>;

    const inputAriaProps: Record<string, unknown> = {};
    const containerRest: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(remainingRest)) {
        if (k.startsWith("aria-")) {
            inputAriaProps[k] = v;
        } else {
            containerRest[k] = v;
        }
    }

    const renderSliderContent = () => (
        <Box
            {...containerRest}
            ref={setComposedRef}
            onMouseMove={(e: React.MouseEvent<HTMLDivElement>) => {
                handleMouseMoveTrack(e);
                externalOnMouseMove?.(e);
            }}
            onPointerDown={(e: React.PointerEvent<HTMLDivElement>) => {
                if (!disabled) setIsDragging(true);
                externalOnPointerDown?.(e);
            }}
            onPointerUp={(e: React.PointerEvent<HTMLDivElement>) => {
                setIsDragging(false);
                externalOnPointerUp?.(e);
            }}
            onMouseDown={(e: React.MouseEvent<HTMLDivElement>) => {
                if (!disabled) setIsDragging(true);
                externalOnMouseDown?.(e);
            }}
            onMouseUp={(e: React.MouseEvent<HTMLDivElement>) => {
                setIsDragging(false);
                externalOnMouseUp?.(e);
            }}
            className={`--slider --${type || SLIDER.Default} ${showKnobOnHover ? '--knob-hover' : ''} ${disabled ? '--disabled' : ''} flex rel ${className}`.trim()}
            style={{ ...style }}>
            <Box ref={track} className={`--slider-track abs fill`} />
            {showGhostBar && <Box ref={ghost} className="--slider-ghost abs fill" />}
            <Box className={`--slider-track-filled abs fill`} style={{ width: `calc(var(--value) * 1%)` }} />
            <Box ref={knob} className={`--slider-knob --tooltip-knob abs`} />

            <Input 
                {...inputAriaProps}
                ref={input}
                id={id}
                name={name}
                disabled={disabled}
                readOnly={readOnly}
                onInput={handleInput}
                onPointerDown={() => { if (!disabled) setIsDragging(true); }}
                onPointerUp={() => setIsDragging(false)}
                onPointerCancel={() => setIsDragging(false)}
                className={`abs fill`}
                tabIndex={disabled ? -1 : 0}
                type={type || SLIDER.Default} 
                defaultValue={_value}
                step={step} 
                max={max} 
                min={min} />

        </Box>
    );

    if (showToolTip === true) {
        const initialTitle = formatValue ? formatValue(_value) : (roundValue ? _value.toFixed(2) : _value);
        return (
            <ToolTip 
                ref={tooltip}
                show={isDragging}
                position={POSITION.Top} 
                margin={15}
                anchorName="--tooltip-knob"
                title={<Span ref={tooltipTextRef}>{initialTitle}</Span>}
            >
                {renderSliderContent()}
            </ToolTip>
        );
    }

    return renderSliderContent();

}

Slider.displayName = `Zuz.Slider`

export default Slider