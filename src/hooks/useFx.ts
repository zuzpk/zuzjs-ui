import { RefObject, useEffect, useMemo, useRef } from "react";
import { animationTransition, buildWithStyles, getAnimationCurve } from "../funs/css";
import { animationProps, dynamic } from "../types";
import useReducedMotion from "./useReducedMotion";

const toKebabCase = (prop: string): string =>
    prop.startsWith("--") ? prop : prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

const useFx = (
    fx?: animationProps & {
        /** Offset when transition is active */
        offset?: number;
        /** Offset when transition is inactive */
        margin?: number;
        watch?: string[]
    }, 
    ref?: RefObject<HTMLElement | null>
) => {
    const appliedKeys = useRef<string[]>([]);
    const hasMounted = useRef(false);
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        if (fx?.when === true) {
            hasMounted.current = true;
        } else if (!fx?.when) {
            hasMounted.current = false;
        }
    }, [fx?.transition, fx?.when]);

    useEffect(() => {
        const el = ref?.current;
        if (!el || !fx || !fx.clearAtEnd) return;

        const handleFinish = (e: TransitionEvent) => {
            if (appliedKeys.current.includes(e.propertyName)) {
                if (fx.clearAtEnd === true) {
                    el.style.transform = '';
                    el.style.filter = '';
                    appliedKeys.current.forEach(key => el.style.removeProperty(key));
                }
            }
        };

        el.addEventListener('transitionend', handleFinish);
        return () => el.removeEventListener('transitionend', handleFinish);
    }, [fx, ref]);

    // Parallax base styling with proper cleanup on unmount/disable
    useEffect(() => {
        if (typeof window === 'undefined' || !ref?.current) return;
        const el = ref.current;

        if (fx?.scroll || fx?.mouse) {
            const prevWillChange = el.style.willChange;
            const prevTranslate = el.style.translate;
            const prevTransition = el.style.transition;

            el.style.willChange = `transform`;
            el.style.translate = `var(--fx-x, 0px) var(--fx-y, 0px)`;
            el.style.transition = `translate 0.1s ${fx.curve ? getAnimationCurve(fx.curve) : 'var(--spring)'}`;

            return () => {
                el.style.willChange = prevWillChange;
                el.style.translate = prevTranslate;
                el.style.transition = prevTransition;
            };
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [Boolean(fx?.scroll), Boolean(fx?.mouse), fx?.curve]);

    const watchKey = fx?.watch ? fx.watch.join(",") : "";

    const result = useMemo(() => {
        if (!fx) return { style: {} as dynamic, keys: [] as string[] };

        const { transition, from, to, exit, when, duration = 0.3, delay = 0, curve, margin = 0, offset = 20, watch = [] } = fx;

        const isWaitingForFirstPosition = when === false && !hasMounted.current;

        // Honour OS accessibility preference — cross-fade only, no motion
        if (reducedMotion) {
            return {
                keys: ["opacity"],
                style: {
                    opacity: when === false ? 0 : 1,
                    transition: 'opacity 0.15s linear',
                    pointerEvents: when === false ? 'none' : undefined,
                }
            };
        }

        const { from: _f, to: _t } = transition 
            ? animationTransition(transition, offset, margin) 
            : { from: from || {}, to: to || {} };

        const activeStyles: dynamic = when === undefined ? { ..._f, ..._t } : when ? { ..._t } : (exit || _f);

        const _curve = getAnimationCurve(curve);
        const transitionList: string[] = [];
        const seenTransitionProps = new Set<string>();
        const built = buildWithStyles(activeStyles);
        const controlsOpacity = (
            (`opacity` in (_f || {})) ||
            (`opacity` in (_t || {})) ||
            (`opacity` in (exit || {}))
        );

        const kebabKeys = Object.keys(built).map(toKebabCase);
        const finalStyles: any = { ...built };

        Object.keys(built).forEach((key) => {
            let transKey = toKebabCase(key);
            if (key === '--fx-x' || key === '--fx-y' || key === '--fx-enter-x' || key === '--fx-enter-y') transKey = 'translate';
            else if (key === '--fx-rotate') transKey = 'rotate';

            if (!seenTransitionProps.has(transKey)) {
                seenTransitionProps.add(transKey);
                transitionList.push(`${transKey} ${duration}s ${_curve} ${delay}s`);
            }
        });

        watch.forEach((key) => {
            const transKey = toKebabCase(key);
            if (!seenTransitionProps.has(transKey)) {
                seenTransitionProps.add(transKey);
                transitionList.push(`${transKey} 0.1s ${_curve} 0s`);
            }
        });

        return {
            keys: kebabKeys,
            style: {
                ...finalStyles,
                transition: isWaitingForFirstPosition ? 'none' : transitionList.join(`, `),
                opacity: controlsOpacity ? (isWaitingForFirstPosition ? 0 : finalStyles.opacity) : finalStyles.opacity,
                pointerEvents: isWaitingForFirstPosition ? 'none' : finalStyles.pointerEvents,
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fx, watchKey, reducedMotion]);

    useEffect(() => {
        appliedKeys.current = result.keys;
    }, [result.keys]);

    return { style: result.style };
};

export default useFx
