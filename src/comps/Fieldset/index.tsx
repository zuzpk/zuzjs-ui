"use client";

import { Ref } from "react"
import { useBase } from "../../hooks"
import { useTheme } from "../../hooks/useColorScheme"
import { BoxProps, Variant } from "../../types"
import Box from "../Box"
import { FieldsetProps } from "./types"

const Fieldset = ({
    ref,
    children,
    ...props
} : FieldsetProps & {
    ref?: Ref<HTMLDivElement>
}) => {

    const { legend, legendPlacement, variant, ...pops } = props
    const { variant: themeVariant } = useTheme(true)!
    const {
        className,
        style,
        rest
    } = useBase<"div">(pops)

    return <Box 
        {...(rest as BoxProps)}
        ref={ref}
        as={`--fieldset --rel --flex --${variant || themeVariant || Variant.Medium} ${className}`.trim()}
        style={style}>
            {legend ? (
                <Box as={`--legend --abs --${legendPlacement || `top-start`}`}>
                    {typeof legend === "string" ? <legend>{legend}</legend> : legend}
                </Box>
            ) : null}
        {children}
    </Box>

}

export default Fieldset