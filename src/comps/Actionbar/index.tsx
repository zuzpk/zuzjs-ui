"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useBase } from "../../hooks";
import { Position } from "../../types/enums";
import Box from "../Box";
import ActionItem from "./item";
import { ActionBarHandler, ActionBarProps } from "./types";
import { BoxProps } from "../../types";


/**
 * Actionbar component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Actionbar />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Actionbar sticky={true} />
 * ```
 * @param sticky - sticky prop
 */
const ActionBar = forwardRef<ActionBarHandler, ActionBarProps>((props, ref) => {

    const { items = [], name, selected, position, onSwitch, ...pops } = props
    
    const self = useRef<HTMLDivElement>(null)

    const [ _selected, setSelected ] = useState<number | string>(selected ?? items[0]?.tag ?? 0)

    useEffect(() => {
        if (selected !== undefined) {
            setSelected(selected)
        }
    }, [selected])

    useImperativeHandle(ref, () => ({
        show: () => {
            if (self.current) {
                self.current.style.setProperty(`--tip-s`, `1`)
            }
        }
    }), [])

    const track = useCallback(({ x, y } : PointerEvent) => {
        if ( self.current ){
            const bounds = self.current.getBoundingClientRect()
            self.current.style.setProperty(`--tip-x`, `${x - bounds.left}`)
            self.current.style.setProperty(`--tip-y`, `${y - bounds.top}`)
            self.current.style.setProperty(`--tip-s`, `1`)
        }
    }, [])

    const tear = useCallback(() => {
        if ( self.current ){
            self.current.removeEventListener(`pointerleave`, tear)
            self.current.removeEventListener(`pointermove`, track)
            self.current.style.setProperty(`--tip-s`, `0`)
        }
    }, [track])

    const initTrack = useCallback(() => {
        if ( self.current ){
            self.current.addEventListener(`pointerleave`, tear)
            self.current.addEventListener(`pointermove`, track)
        }
    }, [tear, track])

    const handleItemHover = useCallback((idx: number) => {
        if (self.current) {
            self.current.style.setProperty(`--tip-m`, `${idx}`)
        }
    }, [])

    useEffect(() => {
        const el = self.current
        if (!el) return
        el.style.setProperty(`--tip-w`, items.reduce((longest, item) => {
            return item.label.length > longest.length ? item.label : longest;
        }, '').length.toString())
        el.style.setProperty(`--tip-s`, `0`)
        el.style.setProperty(`--tip-l`, `${items.length}`)
        el.addEventListener(`pointerenter`, initTrack)
        return () => {
            el.removeEventListener(`pointerenter`, initTrack)
            el.removeEventListener(`pointerleave`, tear)
            el.removeEventListener(`pointermove`, track)
        }
    }, [items, initTrack, tear, track])

    const {
        className,
        style,
        rest
    } = useBase(pops)


    return <Box 
        ref={self}
        style={style}
        className={[
            `--actionbar flex aic ${className}`,
            `${!position || position == Position.Auto ? `rel` : `--${position}`}`
        ].join(` `).trim()}
        {...rest as BoxProps}>

        {items.map((item, index) => <ActionItem 
            selected={(item.tag !== undefined && _selected === item.tag) || _selected === index}
            key={`actionbar-action-${index}-${item.label.toLowerCase().replace(/\s+/g, `-`)}`} 
            onHover={handleItemHover}
            {...item}
            idx={index}
            onClick={() => {
                const nextTag = item.tag ?? index
                setSelected(nextTag)
                onSwitch?.(item.tag ?? String(index))
                item.onClick?.()
            }}
        />)}

        <Box className={`--tip abs`}>
            <Box className={`--track flex aic`}>
            {items.map(({ label }, index) => <Box
                key={`tool-tip-${index}-${label.toLowerCase().replace(/\s+/g, `-`)}`}
                className={`--lb`}>{label}</Box>)}
            </Box>
        </Box>

    </Box>

})

ActionBar.displayName = `Zuz.ActionBar`

export default ActionBar;