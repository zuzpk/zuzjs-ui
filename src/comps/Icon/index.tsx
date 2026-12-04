"use client";

import { forwardRef, MutableRefObject, Ref, useCallback } from "react";
import { useBase } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { Variant } from "../../types/enums";
import Span from "../Span";
import { IconProps } from "./types";

/**
 * Icon component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Icon name="star" />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Icon name="star" variant="lg" color="gold" />
 * ```
 * @param name - name prop
 * @param variant - Visual variant or style
 * @param color - color prop
 */
const Icon = forwardRef<HTMLDivElement, IconProps>((props, ref) => {

    const { name, pathCount, variant, color, size, prefix, animated, ...pops } = props;
    const { variant: themeVariant } = useTheme(true)!
    const {
        className,
        style,
        rest
    } = useBase<"div">(pops);

    const { ref: restRef, ...divRest } = rest as typeof rest & { ref?: Ref<HTMLDivElement> };

    const mergedRef = useCallback((node: HTMLDivElement | null) => {
        if (typeof ref === "function") {
            ref(node);
        } else if (ref) {
            (ref as MutableRefObject<HTMLDivElement | null>).current = node;
        }
        if (typeof restRef === "function") {
            restRef(node);
        } else if (restRef) {
            (restRef as MutableRefObject<HTMLDivElement | null>).current = node;
        }
    }, [ref, restRef]);

    const isStringName = typeof name === "string";
    const safePathCount = Math.max(0, Math.floor(pathCount || 0));

    return <div
        aria-hidden={!divRest["aria-label"] ? true : undefined}
        {...divRest}
        style={{
            color,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            lineHeight: 1,
            flexShrink: 0,
            ...style,
            ...(size ? { fontSize: size } : {})
        }}
        className={`${isStringName ? `${prefix ?? `icon`}-${name}` : ``} --icon --${variant || themeVariant || Variant.Small} ${className}`.trim()}
        ref={mergedRef}>
            {isStringName
                ? Array.from({ length: safePathCount }, (_, i) => <Span
                    key={`${name}-layer-${i}`}
                    className={`path${i + 1}`}
                />)
                : name}
        </div>

})

Icon.displayName = `Zuz.Icon`

export default Icon