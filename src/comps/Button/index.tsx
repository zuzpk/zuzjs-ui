"use client";
import { removeDuplicateWords } from '@zuzjs/core';
import { Ref, RefObject, useCallback, useRef } from 'react';
import { useBase } from '../../hooks';
import { useTheme } from '../../hooks/useColorScheme';
import { Variant } from '../../types';
import Icon from '../Icon';
import Span from '../Span';
import Spinner from '../Spinner';
import { SPINNER } from '../Spinner/types';
import ToolTip from '../Tooltip';
import { ButtonProps, ButtonState } from './types';

const assignRef = <T,>(target: Ref<T> | undefined, value: T | null) => {
    if (!target) return;
    if (typeof target === "function") {
        target(value);
        return;
    }
    (target as { current: T | null }).current = value;
};

/**
 * Button component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Button onClick={() => console.log("clicked")}>Click me</Button>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Button kind="solid" variant="primary" icon="check" state="loading" spinner="simple">Save Changes</Button>
 * ```
 * @param onClick - Callback function triggered on click
 * @param kind - kind prop
 * @param variant - Visual variant or style
 * @param icon - Icon identifier
 * @param state - state prop
 * @param spinner - spinner prop
 */
const Button = ({ ref, ...props} : ButtonProps) => {

    const { 
        reset, 
        kind = `solid`,
        variant, 
        tooltip,
        tooltipProps,
        alignment = `center`,
        reverse,
        type = `button`,
        icon, iconSize, children, withLabel, spinner, state, disabled, ...pops } = props

    const innerRef = useRef<HTMLButtonElement>(null)
    const {
        style,
        className,
        rest
    } = useBase<"button">(pops, innerRef as RefObject<HTMLElement | null>)

    const { ref: baseRef, ...restProps } = rest
    const latestRefs = useRef({ ref, baseRef })
    latestRefs.current = { ref, baseRef }

    const composedRef = useCallback((node: HTMLButtonElement | null) => {
        innerRef.current = node
        assignRef(latestRefs.current.ref as Ref<HTMLButtonElement> | undefined, node)
        assignRef(latestRefs.current.baseRef as Ref<HTMLButtonElement> | undefined, node)
    }, [])

    const theme = useTheme(true)
    const resolvedVariant = variant || theme?.variant || Variant.Medium
    
    const _alignment = alignment === `start` ? `--jcs` : alignment === `end` ? `--jce` : `--jcc`

    const _button = <button
        type={type}
        aria-busy={state == ButtonState.Loading || undefined}
        className={removeDuplicateWords(`--button ${tooltip ? `--tooltip-anchor` : ``} --${kind} --${resolvedVariant} --flex ${reverse ? `--reverse` : ``} --aic ${!reset ? _alignment : ``} ${icon ? `--with-icon` : ``} --no-shrink ${className}`).trim().replace(/\s+/g, ' ')}
        style={style}
        ref={composedRef}
        disabled={state == ButtonState.Loading || props.skeleton?.enabled || disabled}
        {...restProps}>
        
        { state == ButtonState.Loading && <Spinner variant={resolvedVariant} type={spinner || SPINNER.Simple} />}

        { ( !state || state == ButtonState.Normal ) && <>
            {icon && <Icon
                variant={iconSize}
                name={icon} />}

            {withLabel === true ? <Span>{children}</Span> : children}
        </>}

    </button>

    return tooltip ? <ToolTip title={tooltip} {...tooltipProps}>{_button}</ToolTip> : _button;
}

Button.displayName = `Zuz.Button`

export default Button