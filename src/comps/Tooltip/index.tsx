"use client";
import { useAnchor } from "@zuzjs/hooks";
import { cloneElement, CSSProperties, FocusEvent, isValidElement, ReactElement, Ref, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBase, useFx, useIsomorphicLayoutEffect } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { BoxProps, Position, TRANSITION_CURVES, TRANSITIONS, Variant } from "../../types";
import Box from "../Box";
import Text from "../Text";
import { ToolTipController, ToolTipProps, ToolTipTransition } from "./types";

/**
 * Tooltip component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Tooltip title="Helpful text">Hover me</Tooltip>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Tooltip title="Full description here" position="top" variant="sm">Information icon</Tooltip>
 * ```
 */
const ToolTip = ({
    ref,
    ...props
} : ToolTipProps & {
    ref?: Ref<ToolTipController>
}) => {

    const { title, position, 
        margin = 4, 
        anchorName = '--tooltip-anchor',
        children, show, variant, transition: transitionProp, ...pops } = props;
    const { style, className, rest } = useBase<"div">(pops);
    const dx = position || Position.Top;
    const tooltipRef = useRef<HTMLDivElement>(null);
    const tooltipId = useId();
    const [ forcedVisible, setForcedVisible ] = useState(false);
    const [ focused, setFocused ] = useState(false);
    const [ dismissed, setDismissed ] = useState(false);
    const [ fallbackStyle, setFallbackStyle ] = useState<{ top: number; left: number; position: "fixed" } | null>(null);

    const supportsCssAnchor = useMemo(() => {
        if (typeof window === "undefined" || typeof CSS === "undefined" || typeof CSS.supports !== "function") {
            return false;
        }
        return CSS.supports("position-anchor: --zuz-anchor") && CSS.supports("top: anchor(top)");
    }, []);

    const { root: trigger, hovered, anchorName: _anchorName, canUseDocument, anchorRef } = useAnchor(children, anchorName);
    const rawVisible = show === true || forcedVisible || hovered || focused;
    const isVisible = !dismissed && rawVisible;

    useEffect(() => {
        if (!rawVisible && dismissed) {
            setDismissed(false);
        }
    }, [rawVisible, dismissed]);

    useEffect(() => {
        if (!isVisible || typeof document === "undefined") return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setDismissed(true);
                setForcedVisible(false);
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [isVisible]);

    const { tooltip: themeTooltip } = useTheme(true)!;

    const transition: ToolTipTransition = transitionProp ?? themeTooltip?.transition ?? `slide`;

    const [ shouldRenderPortal, setShouldRenderPortal ] = useState(isVisible);
    useEffect(() => {
        if (isVisible) {
            setShouldRenderPortal(true);
            return;
        }
        if (!shouldRenderPortal) return;
        if (transition === `none`) {
            setShouldRenderPortal(false);
            return;
        }
        const timer = setTimeout(() => setShouldRenderPortal(false), 220);
        return () => clearTimeout(timer);
    }, [isVisible, shouldRenderPortal, transition]);

    const tooltipAnimation = useFx(transition === `none` ? {
        from: {},
        to: {},
        when: isVisible,
        duration: 0
    } : transition === `scale` ? {
        from: { scale: 0.82, opacity: 0 },
        to: { scale: 1, opacity: 1 },
        when: isVisible,
        duration: 0.18,
        curve: themeTooltip?.curve || TRANSITION_CURVES.EaseInOut,
    } : {
        transition: dx === Position.Top ? TRANSITIONS.SlideInTop :
            dx === Position.Bottom ? TRANSITIONS.SlideInBottom
                : dx === Position.Left ? TRANSITIONS.SlideInLeft
                    : TRANSITIONS.SlideInRight,
        when: isVisible,
        duration: 0.2,
        offset: margin + 6,
        margin: dx === Position.Top || dx === Position.Left ? -margin : margin,
        curve: themeTooltip?.curve || TRANSITION_CURVES.EaseInOut,
    });

    const scaleOrigin = dx === Position.Top
        ? `50% 100%`
        : dx === Position.Bottom
            ? `50% 0%`
            : dx === Position.Left
                ? `100% 50%`
                : `0% 50%`;

    const staticMarginOffsetStyle = transition === `slide`
        ? {}
        : dx === Position.Top
            ? { "--fx-y": `-${margin}px` }
            : dx === Position.Bottom
                ? { "--fx-y": `${margin}px` }
                : dx === Position.Left
                    ? { "--fx-x": `-${margin}px` }
                    : { "--fx-x": `${margin}px` };

    const updatePosition = useCallback(() => {
        if (typeof window === "undefined") return;
        const anchorEl = anchorRef?.current;
        const tipEl = tooltipRef.current;
        if (!anchorEl || !tipEl) return;

        const anchorRect = anchorEl.getBoundingClientRect();
        const tipRect = tipEl.getBoundingClientRect();
        const viewportPadding = 8;
        const gap = margin + 6;

        let top = 0;
        let left = 0;

        if (dx === Position.Top) {
            top = anchorRect.top - tipRect.height - gap;
            left = anchorRect.left + anchorRect.width / 2 - tipRect.width / 2;
        } else if (dx === Position.Bottom) {
            top = anchorRect.bottom + gap;
            left = anchorRect.left + anchorRect.width / 2 - tipRect.width / 2;
        } else if (dx === Position.Left) {
            top = anchorRect.top + anchorRect.height / 2 - tipRect.height / 2;
            left = anchorRect.left - tipRect.width - gap;
        } else {
            top = anchorRect.top + anchorRect.height / 2 - tipRect.height / 2;
            left = anchorRect.right + gap;
        }

        // Flip on overflow for better fallback behavior.
        if (dx === Position.Top && top < viewportPadding) {
            top = anchorRect.bottom + gap;
        } else if (dx === Position.Bottom && top + tipRect.height > window.innerHeight - viewportPadding) {
            top = anchorRect.top - tipRect.height - gap;
        } else if (dx === Position.Left && left < viewportPadding) {
            left = anchorRect.right + gap;
        } else if (dx === Position.Right && left + tipRect.width > window.innerWidth - viewportPadding) {
            left = anchorRect.left - tipRect.width - gap;
        }

        top = Math.max(viewportPadding, Math.min(top, window.innerHeight - tipRect.height - viewportPadding));
        left = Math.max(viewportPadding, Math.min(left, window.innerWidth - tipRect.width - viewportPadding));

        setFallbackStyle({ top, left, position: "fixed" });
    }, [anchorRef, dx, margin]);

    useIsomorphicLayoutEffect(() => {
        if (!isVisible || !canUseDocument || supportsCssAnchor || !shouldRenderPortal) {
            return;
        }

        updatePosition();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [canUseDocument, isVisible, shouldRenderPortal, supportsCssAnchor, updatePosition]);

    useImperativeHandle(ref, () => ({
        show: () => {
            setDismissed(false);
            setForcedVisible(true);
        },
        hide: () => setForcedVisible(false),
        setPosition: (pos: { x: number, y: number }) => {
            setFallbackStyle({ top: pos.y, left: pos.x, position: "fixed" });
        }
    }), []);

    const enhancedTrigger = useMemo(() => {
        const attachProps = (el: ReactElement<any>) => {
            const elProps = el.props as Record<string, any>;
            const existingDescribedBy = elProps['aria-describedby'];
            const describedBy = isVisible
                ? (existingDescribedBy ? `${existingDescribedBy} ${tooltipId}` : tooltipId)
                : existingDescribedBy;

            return cloneElement(el, {
                'aria-describedby': describedBy,
                onFocus: (e: FocusEvent) => {
                    setDismissed(false);
                    setFocused(true);
                    elProps.onFocus?.(e);
                },
                onBlur: (e: FocusEvent) => {
                    setFocused(false);
                    elProps.onBlur?.(e);
                },
            });
        };

        if (isValidElement(trigger)) {
            return attachProps(trigger as ReactElement<any>);
        }
        if (Array.isArray(trigger)) {
            let enhanced = false;
            return trigger.map((child) => {
                if (!enhanced && isValidElement(child)) {
                    enhanced = true;
                    return attachProps(child as ReactElement<any>);
                }
                return child;
            });
        }
        return trigger;
    }, [trigger, isVisible, tooltipId]);

    const anchorOffsetStyles: CSSProperties = supportsCssAnchor
        ? ({
            ...staticMarginOffsetStyle,
            ...(dx === Position.Top || dx === Position.Bottom
                ? { "--fx-x": "-50%" }
                : { "--fx-y": "-50%" }),
        } as CSSProperties)
        : {};

    return <>
        {enhancedTrigger}
        {canUseDocument && shouldRenderPortal
            ? createPortal(<Box
                {...(rest as BoxProps)}
                id={tooltipId}
                role="tooltip"
                aria-hidden={!isVisible}
                ref={tooltipRef as Ref<HTMLDivElement>}
                style={{
                    ...style,
                    ...(supportsCssAnchor ? { positionAnchor: _anchorName } : (fallbackStyle || { position: "fixed", visibility: "hidden" })),
                    ...tooltipAnimation.style,
                    ...(transition === `scale` ? { transformOrigin: scaleOrigin } : {}),
                    ...(transition === `none` ? { transition: `none`, opacity: isVisible ? 1 : 0 } : {}),
                    ...anchorOffsetStyles,
                }}
                as={`--tooltip --visb-${isVisible} --${variant || themeTooltip?.variant || Variant.Small} --${dx} abs ${className}`.trim()}>
                {typeof title === 'string' ? <Text as={`--text rel`}>{title}</Text> : title}
            </Box>
            , document.body)
            : null}
    </>;

};

ToolTip.displayName = `Zuz.ToolTip`;

export default ToolTip;