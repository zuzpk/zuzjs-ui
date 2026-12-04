"use client";

import { forwardRef, ReactNode, useMemo } from "react";
import { useTheme } from "../../hooks/useColorScheme";
import { Variant } from "../../types/enums";
import Box from "../Box";
import Span from "../Span";
import { isKeyCombination, KeyboardKey, KeyboardKeyProps, KeysLabelMap, KeysMap } from "./types";

/**
 * KeyboardKeys component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <KeyboardKeys keys={["Ctrl", "K"]} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <KeyboardKeys keys={["Cmd", "Shift", "P"]} size="sm" variant="dark" />
 * ```
 * @param keys - keys prop
 * @param size - Component size
 * @param variant - Visual variant or style
 */
const KeyBoardKeys = forwardRef<HTMLDivElement, KeyboardKeyProps>(({
    children,
    keys,
    as,
    className,
    variant,
    ...rest
}, ref) => {

    const { variant: themeVariant } = useTheme(true)!

    const _meta = useMemo<{ keys: KeyboardKey | KeyboardKey[]; children: ReactNode }>(() => {
        if ( isKeyCombination(keys) ){
            let c: ReactNode = null;
            const ks : KeyboardKey[] = String(keys).split(`+`)
                .reduce((pa, ca, i, nxt) => {
                    if ( i < nxt.length - 1 ){
                        if (ca) pa.push(ca as KeyboardKey)
                    }
                    else if (ca) {
                        c = ca.toUpperCase()
                    }
                    return pa
                }, [] as KeyboardKey[])

            return {
                keys: ks,
                children: c ?? (typeof children === "string" ? children.toUpperCase() : children)
            }
        }
        return {
            keys,
            children: typeof children === "string" ? children.toUpperCase() : children
        }
    }, [keys, children])

    const resolvedAs = [
        `--keyboard-keys`,
        `--${variant || themeVariant || Variant.Small}`,
        `flex aic`,
        ...(Array.isArray(as) ? as : as ? [as] : []),
        ...(className ? [className] : [])
    ].filter(Boolean).join(" ").trim();

    const content = _meta.children;

    return <Box {...rest} ref={ref} as={resolvedAs}>
        {( Array.isArray(_meta.keys) ? _meta.keys : [_meta.keys]).map((k, i) => <abbr
            key={`${k}-${i}`}
            title={KeysLabelMap[k]}>{KeysMap[k]}</abbr>)}
        {content !== undefined && content !== null && content !== "" ? <Span>{content}</Span> : null}
    </Box>

})

KeyBoardKeys.displayName = `Zuz.KeyboardKeys`

export default KeyBoardKeys