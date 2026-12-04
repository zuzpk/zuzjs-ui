"use client";
import { ChangeEvent, ChangeEventHandler, ClipboardEventHandler, forwardRef, KeyboardEventHandler, MutableRefObject, useEffect, useRef } from 'react';
import { useBase } from '../../hooks';
import { useTheme } from '../../hooks/useColorScheme';
import { Variant } from '../../types';
import Box from '../Box';
import { useFormActions } from '../Form/context';
import Input from '../Input';
import { InputProps } from '../Input/types';

export type PinInputProps = InputProps & {
    mask?: boolean, 
    size?: number,
    length?: number,
}

/**
 * PinInput component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <PinInput length={4} onChange={(pin) => console.log(pin)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <PinInput length={6} onChange={(pin) => console.log(pin)} type="numeric" variant="primary" />
 * ```
 * @param length - Length of PIN/key sequence
 * @param onChange - Callback function triggered when value changes
 * @param type - Component or input type
 * @param variant - Visual variant or style
 */
const PinInput = forwardRef<HTMLInputElement, PinInputProps>((props, ref) => {

    const {
        size,
        length,
        mask,
        name = `pinput`,
        required: rawRequired,
        with: withProp,
        type: _ignoredType,
        onChange: externalOnChange,
        onPaste: externalOnPaste,
        onKeyDown: externalOnKeyDown,
        id,
        className: incomingClassName,
        as,
        value,
        defaultValue,
        style: incomingStyle,
        ...cellProps
    } = props

    const required = Boolean(rawRequired)
    const count = Math.max(1, size || length || 4)
    const inputs = useRef<(HTMLInputElement | null)[]>([])
    const form = useFormActions()
    const setFieldValue = form?.setFieldValue
    const deleteFieldValue = form?.deleteFieldValue
    const _with = withProp !== undefined ? { with: withProp } : {}

    const {
        style,
        className
    } = useBase({ as, className: incomingClassName, style: incomingStyle })

    const syncFormValue = () => {
        if (!name || !setFieldValue) return
        const nextValue = inputs.current.slice(0, count).map(input => input?.value ?? '').join('')
        setFieldValue(name, nextValue)
    }

    const handleInput: ChangeEventHandler<HTMLInputElement> = (event) => {
        const input = event.currentTarget
        const index = parseInt(input.dataset.index || '0', 10)
        const nextInput = inputs.current[index + 1]
        const prevInput = inputs.current[index - 1]
        if (input.value.length === 1 && nextInput) {
            nextInput.focus();
        }
        else if (input.value.length === 0 && prevInput) {
            prevInput.focus();
        }

        syncFormValue()
        externalOnChange?.(event)
    }

    const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = (event) => {
        const input = event.currentTarget
        const index = parseInt(input.dataset.index || '0', 10)

        if (event.key === 'Backspace' && !input.value && index > 0) {
            event.preventDefault()
            const prevInput = inputs.current[index - 1]
            if (prevInput) {
                prevInput.value = ''
                prevInput.focus()
                syncFormValue()
                externalOnChange?.({
                    ...event,
                    target: prevInput,
                    currentTarget: prevInput,
                } as unknown as ChangeEvent<HTMLInputElement>)
            }
        } else if (event.key === 'ArrowLeft' && index > 0) {
            event.preventDefault()
            inputs.current[index - 1]?.focus()
        } else if (event.key === 'ArrowRight' && index < count - 1) {
            event.preventDefault()
            inputs.current[index + 1]?.focus()
        }

        externalOnKeyDown?.(event)
    }

    const handlePaste: ClipboardEventHandler<HTMLInputElement> = (event) => {
        event.preventDefault()

        const startIndex = parseInt(event.currentTarget.dataset.index || '0', 10)
        const pasted = event.clipboardData.getData('text').replace(/\D/g, '')
        const values = pasted.split('')

        if (!values.length) {
            externalOnPaste?.(event)
            return
        }

        let lastFilledIndex = startIndex

        for (let offset = 0; offset < values.length; offset++) {
            const currentIndex = startIndex + offset
            const input = inputs.current[currentIndex]

            if (!input) {
                break
            }

            input.value = values[offset]
            lastFilledIndex = currentIndex
        }

        const firstEmptyIndex = inputs.current.findIndex((input, index) => index >= startIndex && input && !input.value)
        const focusIndex = firstEmptyIndex >= 0 ? firstEmptyIndex : lastFilledIndex
        const targetInput = inputs.current[focusIndex] ?? event.currentTarget
        targetInput?.focus()

        syncFormValue()
        externalOnChange?.({
            ...event,
            target: targetInput,
            currentTarget: targetInput,
        } as unknown as ChangeEvent<HTMLInputElement>)
        externalOnPaste?.(event)
    }

    const { variant: themeVariant } = useTheme(true)!
    
    useEffect(() => {
        inputs.current = inputs.current.slice(0, count);
    }, [count]);

    useEffect(() => {
        return () => {
            if (name) deleteFieldValue?.(name)
        }
    }, [deleteFieldValue, name]);

    const valueChars = value !== undefined && value !== null ? String(value).split('') : null
    const defaultChars = defaultValue !== undefined && defaultValue !== null ? String(defaultValue).split('') : null
 
    return <Box 
        id={id}
        name={name}
        style={style}
        className={`--otp --${cellProps.variant ?? themeVariant ?? Variant.Medium} flex aic rel ${className}`.trim()}
        data-required={required}
        data-size={count}
        {..._with}>
        {Array.from({ length: count }).map((_, i) => <Input 
            autoComplete="one-time-code"
            inputMode="numeric"
            aria-label={`Digit ${i + 1} of ${count}`}
            id={id ? `${id}-${i}` : undefined}
            data-index={i}
            key={`pin-${i}`}
            ref={(el : HTMLInputElement | null) => {
                inputs.current[i] = el
                if (i === 0 && ref) {
                    if (typeof ref === 'function') {
                        ref(el)
                    } else {
                        (ref as MutableRefObject<HTMLInputElement | null>).current = el
                    }
                }
            }}
            numeric={true}
            value={valueChars ? (valueChars[i] ?? '') : undefined}
            defaultValue={!valueChars && defaultChars ? (defaultChars[i] ?? '') : undefined}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            maxLength={1}
            placeholder={mask ? `·` : `0`}
            type={mask ? `password` : 'text'}
            {...cellProps} />)}
    </Box>
        
})

PinInput.displayName = `Zuz.PinInput`

export default PinInput