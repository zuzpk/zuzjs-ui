"use client";
import { ChangeEvent, forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { RADIO, Variant } from "../../types/enums";
import Box from "../Box";
import Input from "../Input";
import Label, { LabelProps } from "../Label";
import { RadioHandler, RadioProps } from "./types";
import { InputProps } from "../Input/types";
import { useTheme } from "../../hooks/useColorScheme";

/**
 * Radio component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Radio label="Option 1" value="opt1" onChange={(val) => console.log(val)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Radio label="Option 1" value="opt1" defaultChecked={true} variant="primary" />
 * ```
 * @param label - Label text for the component
 * @param value - Current value
 * @param onChange - Callback function triggered when value changes
 * @param defaultChecked - Whether component is checked by default
 * @param variant - Visual variant or style
 */
const Radio = forwardRef<RadioHandler, RadioProps>((props, _ref) => {

    const {
        children,
        className,
        name,
        required,
        type,
        value,
        variant,
        checked: checkedProp,
        defaultChecked,
        disabled,
        readOnly,
        id,
        onChange,
        onSwitch,
        ...pops
    } = props;

    const isControlled = checkedProp !== undefined;
    const resolvedValue = value ?? `rd`;
    const [ internalChecked, _setChecked ] = useState(Boolean(checkedProp ?? defaultChecked ?? false));
    const isChecked = isControlled ? Boolean(checkedProp) : internalChecked;
    const checkedRef = useRef(isChecked);
    checkedRef.current = isChecked;

    const { variant: themeVariant } = useTheme(true)!
    const bRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (isControlled) {
            _setChecked(Boolean(checkedProp));
        }
    }, [isControlled, checkedProp]);

    useImperativeHandle(_ref, () => ({
        setChecked: (mode: boolean, triggerChange?: boolean) => {
            if (bRef.current) {
                bRef.current.checked = mode;
            }
            if (!isControlled) {
                _setChecked(mode);
            }
            if (triggerChange && onSwitch) {
                onSwitch(mode, resolvedValue);
            }
        },
        toggle: (triggerChange?: boolean) => {
            const next = !checkedRef.current;
            if (bRef.current) {
                bRef.current.checked = next;
            }
            if (!isControlled) {
                _setChecked(next);
            }
            if (triggerChange && onSwitch) {
                onSwitch(next, resolvedValue);
            }
        }
    }), [isControlled, onSwitch, resolvedValue]);

    const inputAriaProps: Record<string, unknown> = {};
    const labelRestProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(pops)) {
        if (k.startsWith("aria-") || k === "tabIndex" || k === "autoFocus" || k === "form") {
            inputAriaProps[k] = v;
        } else {
            labelRestProps[k] = v;
        }
    }

    return <Label
        htmlFor={id}
        className={`${className || ""} --${(type || RADIO.Default).toLowerCase()} --radio${!type || type == RADIO.Default ? `` : `card`} --${variant || themeVariant || Variant.Small} flex aic rel`.trim()}
        {...labelRestProps as LabelProps }>
        <Input
            {...inputAriaProps as InputProps}
            ref={bRef}
            id={id}
            checked={isControlled ? isChecked : undefined}
            defaultChecked={!isControlled ? (defaultChecked ?? false) : undefined}
            value={resolvedValue}
            type={`radio`}
            className={`abs`}
            name={name}
            disabled={disabled}
            readOnly={readOnly}
            required={required || false}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
                if (readOnly) return;
                if (!isControlled) {
                    _setChecked(e.target.checked);
                }
                onChange?.(e);
                if (onSwitch) onSwitch(e.target.checked, resolvedValue);
            }} />
        <Box className={`--dot rel`}>
            <Box className={`--rod abs abc`} />
        </Box>
        <Box className={`--value`}>{children}</Box>
        
    </Label>

})

Radio.displayName = `Zuz.Radio`

export default Radio
