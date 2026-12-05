"use client";
import { useDelayed } from "@zuzjs/hooks";
import { forwardRef, ReactNode, useCallback, useMemo } from "react";
import useBase from "../../hooks/useBase";
import { useColorScheme, useTheme } from "../../hooks/useColorScheme";
import { ValueOf } from "../../types";
import { COLORTHEME } from "../../types/enums";
import Button from "../Button";
import Segmented from "../Segmented";
import SVGIcons from "../svgicons";
import { ColorSchemeProps } from "./types";

const SchemeIcon = ({ label, icon }: { label: string; icon: ReactNode }) => (
    <span role="img" aria-label={label} title={label} className="flex aic jcc">
        {icon}
    </span>
);

/**
 * ColorScheme component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <ColorScheme type="system" />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <ColorScheme type="light" variant="sm" onChange={(scheme) => console.log(scheme)} />
 * ```
 * @param type - Component or input type
 * @param variant - Visual variant or style
 * @param onChange - Callback function triggered when value changes
 */
const ColorScheme = forwardRef<HTMLDivElement, ColorSchemeProps>((props, ref) => {

    const { type, variant, className: incomingClassName, ...pops } = props
    const mounted = useDelayed()
    const schemeCtx = useColorScheme()
    const colorScheme = schemeCtx?.colorScheme ?? `system`
    const resolvedScheme = schemeCtx?.resolvedScheme ?? `light`
    const setColorScheme = schemeCtx?.setColorScheme ?? (() => {})
    
    const loopSchemes = useCallback(() => {
        setColorScheme(
            colorScheme == `dark` ? `light`
            : colorScheme == `light` ? `system`
            : `dark`            
        )
    }, [colorScheme, setColorScheme])

    const theme = useTheme(true)
    const themeVariant = theme?.variant

    const { className, style, rest } = useBase({ ...pops, className: incomingClassName })

    const items = useMemo(() => type == `system` ? 
        [
            { tag: `light`, index: 0, label: "", icon: <SchemeIcon label="Light theme" icon={SVGIcons.colorSchemeLight} /> },
            { tag: `system`, index: 1, label: "", icon: <SchemeIcon label="System theme" icon={SVGIcons.colorSchemeSystem} /> },
            { tag: `dark`, index: 2, label: "", icon: <SchemeIcon label="Dark theme" icon={SVGIcons.colorSchemeDark} /> },
        ]
        : 
        [
            { tag: `light`, index: 0, label: "", icon: <SchemeIcon label="Light theme" icon={SVGIcons.colorSchemeLight} /> },
            { tag: `dark`, index: 1, label: "", icon: <SchemeIcon label="Dark theme" icon={SVGIcons.colorSchemeDark} /> },
        ], [type])
    
    const selected = useMemo(() => {
        const activeTag = type === `switch` ? resolvedScheme : colorScheme
        return items.findIndex((i) => i.tag === activeTag)
    }, [items, type, resolvedScheme, colorScheme])
    
    if ( !mounted ) return null;
    if ( (type == `system` || type == `switch`) && selected == -1 ) return null;

    return type == `system` || type == `switch` ? <Segmented 
        ref={ref as any}
        variant={variant || themeVariant}
        className={`--color-scheme --${type} ${className}`.trim()}
        style={style}
        onSwitch={({ tag }) => {
            setColorScheme(tag! as ValueOf<typeof COLORTHEME>)
        }}
        selected={selected}
        items={items}
        {...(rest as any)}
    /> : <Button 
        ref={ref as any}
        aria-label={`Switch color scheme (current: ${colorScheme})`}
        onClick={loopSchemes}
        style={style}
        variant={variant || themeVariant}
        as={`--color-scheme-switch ${className}`.trim()}>{
        colorScheme == `system` ? SVGIcons.colorSchemeSystem
        : colorScheme == `light` ? SVGIcons.colorSchemeLight 
        : SVGIcons.colorSchemeDark
    }</Button>

})

ColorScheme.displayName = `Zuz.ColorScheme`

export default ColorScheme