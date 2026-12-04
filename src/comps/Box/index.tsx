"use client";
import { Ref, RefObject, useCallback, useRef } from "react";
import { useBase } from "../../hooks";
import { BoxProps } from "../../types";
import { useScrollPhysics } from "@zuzjs/hooks";
import { useScrollView } from "../ScrollView/context";

const assignRef = <T,>(target: Ref<T> | undefined, value: T | null) => {
    if (!target) return;
    if (typeof target === "function") {
        target(value);
        return;
    }
    (target as { current: T | null }).current = value;
};

/**
 * Box component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Box>Content goes here</Box>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Box padding="lg" variant="subtle" borderRadius="md" shadow="sm">Styled container with spacing and effects</Box>
 * ```
 * @param padding - padding prop
 * @param variant - Visual variant or style
 * @param borderRadius - borderRadius prop
 * @param shadow - shadow prop
 */
const Box = ({ 
    ref, 
    style,
    scrollPhysics,
    scrollContainer,
    ...props 
}: BoxProps) => {

    const innerRef = useRef<HTMLDivElement>(null)
    
    // Use provided scrollContainer, or get from ScrollView context
    const scrollViewContainer = useScrollView()
    const effectiveScrollContainer = scrollContainer || scrollViewContainer

    const {
        style: _style,
        className,
        rest
    } = useBase<`div`>({ ...props, style }, innerRef as RefObject<HTMLElement | null>)

    const { ref: baseRef, ...restProps } = rest
    const latestRefs = useRef({ ref, baseRef })
    latestRefs.current = { ref, baseRef }

    const composedRef = useCallback((node: HTMLDivElement | null) => {
        innerRef.current = node
        assignRef(latestRefs.current.ref as Ref<HTMLDivElement> | undefined, node)
        assignRef(latestRefs.current.baseRef as Ref<HTMLDivElement> | undefined, node)
    }, [])

    useScrollPhysics(innerRef as RefObject<HTMLElement>, scrollPhysics, effectiveScrollContainer as RefObject<HTMLElement>)

    return <div 
        ref={composedRef}
        style={_style}
        className={className}
        {...restProps} />
}

Box.displayName = `Zuz.Box`

export default Box