"use client";
import { forwardRef, KeyboardEvent, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useBase, useIsomorphicLayoutEffect } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { BoxProps } from "../../types";
import { Variant } from "../../types/enums";
import Box from "../Box";
import SegmentItem from "./item";
import { Segment, SegmentController, SegmentProps } from "./types";


/**
 * Segmented component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Segmented options={["Tab 1", "Tab 2"]} onChange={(val) => console.log(val)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Segmented options={[{ label: "All", value: "all" }, { label: "Active", value: "active" }]} defaultValue="all" />
 * ```
 * @param options - Array of available options
 * @param onChange - Callback function triggered when value changes
 * @param defaultValue - Default value
 */
const Segmented = forwardRef<SegmentController, SegmentProps>((props, ref) => {

    const { 
        fx, 
        items, 
        selected, 
        variant, 
        disabled = false, 
        onSwitch,
        onKeyDown,
        ...pops } = props
    const [ _selected, setSelected ] = useState(selected ?? 0)
    const { className, style, rest } = useBase(pops)
    const _tab = useRef<HTMLDivElement | null>(null)
    const _segmented = useRef<HTMLDivElement | null>(null)
    const { variant : themeVariant } = useTheme(true)!

    const updateIndicator = useCallback(() => {
        const container = _segmented.current;
        const tab = _tab.current;
        if (!container || !tab) return;
        const itemEls = container.querySelectorAll<HTMLElement>('.--segment-item');
        const activeEl = itemEls[_selected];
        if (!activeEl) return;

        const width = activeEl.offsetWidth || activeEl.getBoundingClientRect().width;
        const x = activeEl.offsetLeft;
        tab.style.setProperty(`--w`, `${width}px`);
        tab.style.setProperty(`--x`, `${x}px`);
    }, [_selected]);

    useIsomorphicLayoutEffect(() => {
        updateIndicator();
    }, [updateIndicator, items.length]);

    useEffect(() => {
        const container = _segmented.current;
        if (!container || typeof window === "undefined") return;

        window.addEventListener("resize", updateIndicator, { passive: true });
        let ro: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined") {
            ro = new ResizeObserver(updateIndicator);
            ro.observe(container);
        }

        return () => {
            window.removeEventListener("resize", updateIndicator);
            ro?.disconnect();
        };
    }, [updateIndicator]);

    useEffect(() => {
        if (typeof selected === `number` && selected !== _selected) {
            setSelected(selected);
        }
    }, [selected]);

    /**
     * Handles user selection of a segment.
     */
    const handleSelect = useCallback((index: number, _width: number, _x: number, meta: Segment, force: boolean) => {
        if (disabled) return;
        if (force || _selected !== index) {
            setSelected(index);
            onSwitch?.(meta);
        }
    }, [disabled, _selected, onSwitch]);

    const handleKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(e);
        if (disabled || !items.length) return;

        let nextIndex: number | null = null;
        if (e.key === "ArrowRight") {
            nextIndex = (_selected + 1) % items.length;
        } else if (e.key === "ArrowLeft") {
            nextIndex = (_selected - 1 + items.length) % items.length;
        } else if (e.key === "Home") {
            nextIndex = 0;
        } else if (e.key === "End") {
            nextIndex = items.length - 1;
        }

        if (nextIndex !== null) {
            e.preventDefault();
            const item = items[nextIndex];
            if (nextIndex !== _selected) {
                setSelected(nextIndex);
                onSwitch?.({ ...item, index: nextIndex });
            }
            const itemEls = _segmented.current?.querySelectorAll<HTMLElement>('.--segment-item');
            itemEls?.[nextIndex]?.focus();
        }
    }, [disabled, items, _selected, onSwitch, onKeyDown]);

    useImperativeHandle(ref, () => ({
        setSelected: (index: number) => {
            if ( typeof index === `number` && index !== _selected ) {
                setSelected(index)
            }
        }
    }), [_selected]);

    return <Box
        role="tablist"
        {...rest as BoxProps}
        fx={fx}
        ref={_segmented}
        onKeyDown={handleKeyDown}
        data-selected={_selected}
        className={`${className} --segmented --${variant || themeVariant || Variant.Medium} flex aic rel`.trim()}
        style={style}>

        <Box ref={_tab} className={`--segment-tab --${disabled ? `disabled` : `abled`} abs`} />

        {items.map((item, i) => <SegmentItem
            disabled={disabled}
            onSelect={handleSelect}
            selected={_selected == i} 
            key={`segment-${item.label}-${i}`} 
            meta={{
                ...item,
                index: i
            }} 
        />)}

    </Box>


})

Segmented.displayName = `Zuz.SelectTabs`

export default Segmented;