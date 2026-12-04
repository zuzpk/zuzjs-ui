"use client";

import { forwardRef, MutableRefObject, Ref, useCallback } from 'react';
import { useBase } from '../../hooks';
import { Props } from '../../types';

export type LabelProps = Props<`label`> & {}

/**
 * Label component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Label>Username</Label>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Label required={true} error="Username is required">Username</Label>
 * ```
 * @param required - required prop
 * @param error - error prop
 */
const Label = forwardRef<HTMLLabelElement, LabelProps>((props, ref) => {

    const {
        style,
        className,
        rest
    } = useBase<"label">(props)

    const { ref: restRef, ...labelRest } = rest as typeof rest & { ref?: Ref<HTMLLabelElement> };

    const mergedRef = useCallback((node: HTMLLabelElement | null) => {
        if (typeof ref === 'function') {
            ref(node);
        } else if (ref) {
            (ref as MutableRefObject<HTMLLabelElement | null>).current = node;
        }
        if (typeof restRef === 'function') {
            restRef(node);
        } else if (restRef) {
            (restRef as MutableRefObject<HTMLLabelElement | null>).current = node;
        }
    }, [ref, restRef]);
 
    return <label
        {...labelRest}
        ref={mergedRef}
        style={style}
        className={className} />

})

Label.displayName = `Zuz.Label`

export default Label