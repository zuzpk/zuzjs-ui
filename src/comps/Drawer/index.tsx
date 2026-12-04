"use client";

import { KeyCode, useDevice, useShortcuts } from "@zuzjs/hooks";
import { createContext, Ref, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useBase, useFx } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { BoxProps, DRAWER_SIDE, TRANSITION_CURVES } from "../../types";
import Box from "../Box";
import Button from "../Button";
import Cover from "../Cover";
import { layerManager } from "../layer_manager";
import Overlay from "../Overlay";
import ScrollView from "../ScrollView";
import SVGIcons from "../svgicons";
import { DrawerContextType, DrawerProps } from "./types";

export const DrawerContext = createContext<DrawerContextType | null>(null)

/** Use inside any component rendered inside a Drawer to mark it as having unsaved changes. */
export const useDrawerDirty = () => useContext(DrawerContext)

/**
 * Drawer component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Drawer open={true} onClose={() => setOpen(false)}>Drawer content here</Drawer>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Drawer open={true} onClose={() => setOpen(false)} position="right" size="lg" variant="overlay">Navigation menu</Drawer>
 * ```
 * @param open - Whether drawer/sheet is open
 * @param onClose - Callback function triggered when closing
 * @param position - position prop
 * @param size - Component size
 * @param variant - Visual variant or style
 */
const Drawer = ({
    ref,
    ...props
} : DrawerProps & {
    ref?: Ref<HTMLDivElement>
}) => {

    const { 
        id, index, from, speed, children, margin, animation, prerender, 
        inBackground, 
        forceClose, 
        forceLoading,
        closeBtn,
        hideOnClickOutside = true,
        onClose,
        confirmClose,
        dirty,
        onBeforeClose,
        requestClose,
        ...pops } = props;
    const { drawer: themeDrawer } = useTheme(true)!
    const [ content, setContent ] = useState(children)
    const [ visible, setVisible ] = useState(false)
    const render = prerender ?? themeDrawer?.prerender ?? true
    const [ loading, setLoading ] = useState(false)
    const [ isDirty, setIsDirty ] = useState(false)
    const isDirtyRef = useRef(false)

    const markDirty = useCallback((d: boolean) => {
        isDirtyRef.current = d
        setIsDirty(d)
    }, [])

    // Sync externally-controlled dirty prop
    useEffect(() => {
        if (dirty !== undefined) markDirty(dirty)
    }, [dirty, markDirty])

    const contextValue = useMemo<DrawerContextType>(() => ({
        setDirty: markDirty,
        isDirty,
    }), [isDirty, markDirty])

    const closeDrawer = useCallback(() => {
        setVisible(false)
        isDirtyRef.current = false
        setIsDirty(false)
        onClose?.(id ?? -1)
    }, [id, onClose])

    const tryClose = useCallback(() => {
        if (confirmClose && isDirtyRef.current && onBeforeClose) {
            onBeforeClose(closeDrawer)
        } else {
            closeDrawer()
        }
    }, [confirmClose, onBeforeClose, closeDrawer])

    const closeDrawerRef = useRef(closeDrawer)
    closeDrawerRef.current = closeDrawer
    const tryCloseRef = useRef(tryClose)
    tryCloseRef.current = tryClose

    const stableLayerCloser = useCallback(() => {
        closeDrawerRef.current()
    }, [])

    const {
        className,
        style,
        rest
    } = useBase(pops)

    const shortcutsConfig = useMemo(() => [
        { 
            keys: [KeyCode.Escape], 
            callback: () => {
                if (layerManager.isTop(stableLayerCloser)) tryCloseRef.current();
            }
        }
    ], [stableLayerCloser]);

    useShortcuts(shortcutsConfig)

    useEffect(() => {
        setContent(children);
    }, [children]);

    useEffect(() => {
        if ( visible ){
            layerManager.push(stableLayerCloser)
        }else{
            layerManager.pop(stableLayerCloser)
        }
        return () => layerManager.pop(stableLayerCloser)
    }, [visible, stableLayerCloser])

    useEffect(() => {
        setVisible(true)
    }, [])

    useEffect(() => {
        if (forceClose) {
            closeDrawerRef.current();
        }
    }, [forceClose]);

    useEffect(() => {
        if (requestClose !== undefined) tryCloseRef.current();
    }, [requestClose]);

    useEffect(() => {
        if ( undefined != forceLoading ) setLoading(forceLoading)
    }, [forceLoading]);

    const side = from || themeDrawer?.from || DRAWER_SIDE.Left;
    const isMobile = useDevice().isMobile;

    const _style = useMemo(() => {

        if ( isMobile ){
            switch (side) {
                case DRAWER_SIDE.Left:
                    // translate by the drawer's OWN width + margin, not the viewport
                    return { from: { x: `calc(-100% - var(--m) - 2px)` }, to: { x: 0 } }
                case DRAWER_SIDE.Right:
                    return { from: { x: `calc(100% + var(--m) + 2px)` }, to: { x: 0 } }
                case DRAWER_SIDE.Top:
                    return { from: { y: `calc(-100% - var(--m) - 2px)` }, to: { y: 0 } }
                case DRAWER_SIDE.Bottom:
                    return { from: { y: `calc(100% + var(--m) + 2px)` }, to: { y: 0 } }
                default:
                    return { from: { x: `calc(-100% - var(--m) - 2px)` }, to: { x: 0 } }
            }
        }

        switch (side) {
            case DRAWER_SIDE.Left:
                // Use vw for horizontal, vh for vertical
                return { from: { x: `-100vw` }, to: { x: 0 } }
            case DRAWER_SIDE.Right:
                return { from: { x: `100vw` }, to: { x: 0 } }
            case DRAWER_SIDE.Top:
                return { from: { y: `-100vh` }, to: { y: 0 } }
            case DRAWER_SIDE.Bottom:
                return { from: { y: `100vh` }, to: { y: 0 } }
            default:
                return { from: { x: `-100vw` }, to: { x: 0 } }
        }
    }, [side, isMobile]);

    const drawerAnimation = useFx({
        from: { ..._style.from, opacity: 0 },
        to: { ..._style.to, opacity: 1 },
        when: visible,
        curve: animation || themeDrawer?.animation || TRANSITION_CURVES.EaseInOut,
        duration: speed ?? themeDrawer?.speed ?? 0.5,
        watch: [`scale`]
    })

    const baseZIndex = useMemo(() => 10000 + ((index ?? 0) * 10), [index]);

    return <DrawerContext.Provider value={contextValue}>
        <>
            <Overlay
                onClick={() => {
                    if ( visible && hideOnClickOutside ) tryClose()
                }}
                when={visible} 
                style={{ zIndex: baseZIndex }} />

            <Box
                ref={ref}
                role="dialog"
                aria-modal="true"
                aria-hidden={!visible}
                inert={!visible || undefined}
                className={`--drawer flex cols ${className}  --${side.toLowerCase()} fixed`}
                style={{
                    ...style,
                    ...drawerAnimation.style,
                    ...{"--m" : `${margin ?? themeDrawer?.margin ?? 0}px`},
                    zIndex: baseZIndex + 1,
                    pointerEvents: inBackground == true ? 'none' : 'auto',
                    ...(inBackground == true ? {
                        scale: `0.92`,
                        filter: `blur(2px)`
                    } : {})
                }}
                {...rest as BoxProps}>
                {side === DRAWER_SIDE.Top || side === DRAWER_SIDE.Bottom ? <Box className={`--handle`} /> : null}
                { closeBtn && <Button type="button" aria-label="Close" as={`--close-drawer --close-${closeBtn} --abs --round`} onClick={tryClose}>{SVGIcons.close}</Button> }
                <ScrollView as={`rel`}>
                    {render ? content : visible ? content : null}
                    <Cover when={loading} />
                </ScrollView>
            </Box>
        </>
    </DrawerContext.Provider>

}

Drawer.displayName = `Zuz.Drawer`

export default Drawer