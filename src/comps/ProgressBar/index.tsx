"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"
import { useBase } from "../../hooks"
import { BoxProps } from "../../types"
import Box from "../Box"
import { ProgressBarProps, ProgressHandler } from "./types"

const clampProgress = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))

/**
 * ProgressBar component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <ProgressBar value={65} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <ProgressBar value={65} max={100} variant="success" animated label="65%" />
 * ```
 * @param value - Current value
 * @param max - max prop
 * @param variant - Visual variant or style
 * @param animated - animated prop
 * @param label - Label text for the component
 */
const ProgressBar = forwardRef<ProgressHandler, ProgressBarProps>((props, ref) => {

    const { progress, type, animated, ...pops } = props
    const rootRef = useRef<HTMLDivElement>(null)
    const bar = useRef<HTMLDivElement>(null)
    
    useImperativeHandle(ref, () => ({
        setProgress: (p: number) => {
            if (!bar.current) return
            const clamped = clampProgress(p)
            bar.current.style.width = `${clamped * 100}%`
            bar.current.setAttribute(`data-value`, String(clamped))
            rootRef.current?.setAttribute(`aria-valuenow`, String(Math.round(clamped * 100)))
        },
        getProgress: () => {
            if (!bar.current) return 0
            return +(bar.current.getAttribute(`data-value`) || 0)
        }
    }), [])

    const mountedRef = useRef(false);

    useEffect(() => {
        if (progress === undefined || progress === null || !bar.current) return;
        const el = bar.current;
        const clamped = clampProgress(progress);
        let raf1 = 0;
        let raf2 = 0;

        if (animated && !mountedRef.current && typeof requestAnimationFrame !== "undefined") {
            // Double-rAF: first frame paints initial 0% state (from CSS),
            // second frame triggers the CSS transition to the target value.
            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(() => {
                    el.style.width = `${clamped * 100}%`;
                });
            });
        } else {
            el.style.width = `${clamped * 100}%`;
        }

        mountedRef.current = true;
        el.setAttribute(`data-value`, String(clamped));

        return () => {
            if (raf1) cancelAnimationFrame(raf1);
            if (raf2) cancelAnimationFrame(raf2);
        };
    }, [progress, animated])

    const { className, style, rest } = useBase(pops)
    const ariaValueNow = progress !== undefined && progress !== null ? Math.round(clampProgress(progress) * 100) : undefined

    return <Box
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={ariaValueNow}
        {...rest as BoxProps}
        ref={rootRef}
        className={`--progress ${animated ? `--animated` : ``} flex rel ${className}`.trim()}
        style={style}>
        <Box ref={bar} className={`--bar rel`} />
    </Box>

})

ProgressBar.displayName = `Zuz.ProgressBar`

export default ProgressBar