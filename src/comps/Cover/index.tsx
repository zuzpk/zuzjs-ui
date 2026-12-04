"use client";
import { forwardRef } from "react";
import { useBase } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { ValueOf } from "../../types";
import { TRANSITION_CURVES, TRANSITIONS, Variant } from "../../types/enums";
import { BoxProps } from "../../types/interfaces";
import Group from "../Group";
import Spinner from "../Spinner";
import { SPINNER } from "../Spinner/types";
import Text from "../Text";

export type CoverProps = BoxProps & {
    message?: string,
    spinner?: ValueOf<typeof SPINNER>,
    spinnerSize?: ValueOf<typeof Variant>,
    color?: string,
    when?: boolean,
    hideMessage?: boolean
}

/**
 * Cover component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Cover src="https://example.com/image.jpg" alt="Cover image" />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Cover src="https://example.com/image.jpg" alt="Cover" objectFit="cover" height="400px" />
 * ```
 * @param src - Source URL
 * @param alt - Alt text
 * @param objectFit - objectFit prop
 * @param height - height prop
 */
const Cover = forwardRef<HTMLDivElement, CoverProps >((props, ref) => {

    const { message, spinner, spinnerSize, color, when, hideMessage, ...pops } = props;
    
    const {
        className,
        style,
        rest
    } = useBase(pops)
    const theme = useTheme(true)
    const themeSpinner = theme?.spinner

    if ( `when` in props && props.when == false ){
        return null
    }

    return <Group
        ref={ref}
        role="status"
        aria-busy="true"
        fx={{
            transition: TRANSITIONS.SlideInBottom,
            curve: TRANSITION_CURVES.Liquid,
            duration: 0.5
        }}
        fxDelay={0.1}
        fxStep={0.05}
        className={`--cover flex aic jcc cols abs fill nope nous ${className}`.trim()}
        style={{
            ...style,
            backgroundColor: color || `var(--cover-bg)`
        }}
        {...rest as BoxProps}>
        {<Spinner variant={spinnerSize || themeSpinner?.variant || Variant.Small} type={spinner || themeSpinner?.type || SPINNER.Simple} />}
        {!hideMessage && <Text 
            className={`--label`}
            tfx={`fade`}
            style={{ color: `var(--cover-label)`  }}>{message || `loading`}</Text>}
    </Group>

})

Cover.displayName = `Zuz.Cover`

export default Cover