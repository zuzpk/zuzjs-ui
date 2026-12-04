import { useDrag, useDrop } from "@zuzjs/hooks"
import { ComponentPropsWithRef, CSSProperties, JSX, Ref, RefObject, useCallback, useContext, useMemo, useRef } from "react"
import { TimelineContext } from "../comps/Timeline"
import { cleanProps } from "../funs"
import { buildClassString } from "../funs/css"
import { dynamic, Props, ZuzProps } from "../types"
import useFx from "./useFx"
import useIsomorphicLayoutEffect from "./useIsomorphicLayoutEffect"

type CSSVarStyle = CSSProperties & Record<`--${string}`, string | number>;

const setRef = <T,>(target: Ref<T> | undefined, value: T | null) => {
    if (!target) return;
    if (typeof target === "function") {
        target(value);
        return;
    }
    (target as { current: T | null }).current = value;
}

const toCssSize = (value?: string | number): string | undefined => {
    if (value === undefined || value === null) return undefined;
    return typeof value === "number" ? `${value}px` : value;
}

const safeSerialize = (value: unknown): string => {
    if (!value) return "";
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
};

const useBase = <T extends keyof JSX.IntrinsicElements>(
    props: Props<T>, 
    ref?: RefObject<HTMLElement | null>
) : {
    style: CSSProperties,
    className: string,
    rest: ComponentPropsWithRef<T>
} => {

    const {
        as,
        fx,
        busy = false,
        stripes,
        transition: autoTransition,
        skeleton,
        className,
        propsToRemove,
        draggable,
        dragOptions,
        droppable,
        dropOptions,
        timeline,
        timelineRoot,
        textSize,
        style: incomingStyle,
        square,
        ...rest
    } = props || {}

    const timelineLayer = timeline && typeof timeline !== "string" ? timeline : undefined;
    const timelineLayerId = typeof timeline === "string" ? timeline : timeline?.id;

    // Register/unregister this element as a timeline layer in the nearest provider
    const timelineCtx = useContext(TimelineContext);
    const registerLayer = timelineCtx?.registerLayer;
    const unregisterLayer = timelineCtx?.unregisterLayer;
    const timelineSignature = timelineLayer ? safeSerialize(timelineLayer) : ``;
    const timelineLayerRef = useRef(timelineLayer);
    timelineLayerRef.current = timelineLayer;

    useIsomorphicLayoutEffect(() => {
        const layer = timelineLayerRef.current;
        if (!layer || !registerLayer || !unregisterLayer) return;
        registerLayer(layer);
        return () => unregisterLayer(layer.id);
    }, [registerLayer, timelineSignature, unregisterLayer]);

    // Resolved timeline effects for this layer (empty when no provider or no id match)
    const timelineStyle: CSSProperties = (timelineLayerId && timelineCtx?.effects?.[timelineLayerId] && !timelineCtx?.waapi?.enabled)
        ? timelineCtx.effects[timelineLayerId] as CSSProperties
        : {};

    const [dragCollected, dragRef] = useDrag(() => {
        if (!draggable || !dragOptions) {
            return {
                channel: "__zuz_ui_drag_disabled__",
                when: false,
                observe: () => ({})
            };
        }

        return dragOptions();
    }, [draggable, dragOptions]);

    const [dropCollected, dropRef] = useDrop(() => {
        if (!droppable || !dropOptions) {
            return {
                accepts: "__zuz_ui_drop_disabled__",
                canReceive: () => false,
                observe: () => ({})
            };
        }

        return dropOptions();
    }, [droppable, dropOptions]);

    const dragStyle = (dragCollected as dynamic)?.style || {};
    const dropStyle = (dropCollected as dynamic)?.style || {};
    const dragClassName = (dragCollected as dynamic)?.className || "";
    const dropClassName = (dropCollected as dynamic)?.className || "";

    const { style: _dragStyle, className: _dragClassName, ...dragRest } = (dragCollected as dynamic) || {};
    const { style: _dropStyle, className: _dropClassName, ...dropRest } = (dropCollected as dynamic) || {};

    const incomingRef = (rest as ComponentPropsWithRef<T>).ref as Ref<HTMLElement> | undefined;
    const shouldInjectComposedRef = Boolean(draggable || droppable || incomingRef || timelineRoot);

    const latestRefs = useRef({ incomingRef, ref, timelineRoot, timelineCtx, draggable, dragRef, droppable, dropRef });
    latestRefs.current = { incomingRef, ref, timelineRoot, timelineCtx, draggable, dragRef, droppable, dropRef };

    const composedRef = useCallback((node: HTMLElement | null) => {
        const r = latestRefs.current;
        setRef(r.incomingRef, node);
        setRef(r.ref as Ref<HTMLElement> | undefined, node);
        if (r.timelineRoot && r.timelineCtx?.containerRef) {
            r.timelineCtx.containerRef.current = node as HTMLDivElement | null;
        }
        if (r.draggable) r.dragRef(node);
        if (r.droppable) r.dropRef(node);
    }, []);

    const zuzClasses = [
        className,
        busy === true ? `--is-busy` : ``,
        stripes ? `--has-stripes --stripes-${stripes}` : ``
    ].filter(Boolean).join(` `)

    const animationConfig = useMemo(() => {
        if (autoTransition) {
            return {
                transition: autoTransition,
                duration: 0.3
            };
        }
        return fx;
    }, [autoTransition, fx]);

    const { style: transitionStyle } = useFx(animationConfig, ref as RefObject<HTMLElement> | undefined);

    const skeletonStyle: CSSVarStyle = {};
    if (skeleton?.enabled) {
        const size = toCssSize(skeleton.size);
        const width = toCssSize(skeleton.width);
        const height = toCssSize(skeleton.height);
        const defaultSize = toCssSize(skeleton.defaultSize);
        const radius = toCssSize(skeleton.radius);

        if (size) {
            skeletonStyle["--skeleton-width"] = size;
            skeletonStyle["--skeleton-height"] = size;
        } else {
            if (width) skeletonStyle["--skeleton-width"] = width;
            if (height) skeletonStyle["--skeleton-height"] = height;
            if (defaultSize) skeletonStyle["--skeleton-default-size"] = defaultSize;
        }

        if (radius) {
            skeletonStyle["--skeleton-radius"] = radius;
        }
    }

    const asKey = Array.isArray(as) ? as.join(" ") : (as ?? ``);
    const manifestClasses = useMemo(() => buildClassString(asKey), [asKey]);

    const customFontSize = textSize ? { "--text-size-custom": typeof textSize === "number" ? `${textSize}px` : textSize } as React.CSSProperties : {}

    return {
        style: {
            ...skeletonStyle,
            ...incomingStyle,
            ...transitionStyle,
            ...dragStyle,
            ...dropStyle,
            ...timelineStyle,
            ...customFontSize,
        },
        className: [
            zuzClasses, 
            manifestClasses || ``,
            skeleton?.enabled ? `--skeleton` : ``,
            skeleton?.enabled && skeleton?.type === `CIRCLE` ? `--skeleton-circle` : ``,
            draggable ? `--draggable` : ``,
            droppable ? `--droppable` : ``,
            dragClassName,
            dropClassName,
            square ? `--ratio-square` : ``
        ].filter(Boolean).join(` `),
        rest: {
            ...dragRest,
            ...dropRest,
            ...cleanProps(
                rest as Omit<ZuzProps, keyof ZuzProps>,
                propsToRemove ? [...propsToRemove, `skeleton`] : [`skeleton`]
            ),
            ...(timelineLayerId ? { "data-zuz-timeline-layer": timelineLayerId } : {}),
            ...(shouldInjectComposedRef ? { ref: composedRef } : {}),
        } as ComponentPropsWithRef<T>
    }

}

export default useBase
