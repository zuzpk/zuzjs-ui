"use client";

import { useAnchor } from "@zuzjs/hooks";
import { format, isValid, parse, parseISO } from "date-fns";
import { FocusEventHandler, forwardRef, InputEventHandler, KeyboardEventHandler, MouseEventHandler, MutableRefObject, Ref, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBase } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { Variant } from "../../types/enums";
import Box from "../Box";
import Calendar from "../Calendar";
import { CalendarRangeValue } from "../Calendar/types";
import { useFormActions, useFormFieldError, useFormFieldValue } from "../Form/context";
import Icon from "../Icon";
import Span from "../Span";
import SVGIcons from "../svgicons";
import Text from "../Text";
import Button from "../Button";
import Flex from "../Flex";
import { DatePickerProps } from "./types";

/**
 * DatePicker component.
 *
 * @example
 * // Basic usage - date mode (default)
 * ```tsx
 * <DatePicker onChange={(date) => console.log(date)} />
 * ```
 *
 * @example
 * // Time mode
 * ```tsx
 * <DatePicker mode="time" onDateChange={(date) => console.log(date)} use12Hours />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <DatePicker onChange={(date) => console.log(date)} selected={new Date()} format="MM/dd/yyyy" disabled={false} />
 * ```
 * @param onChange - Callback function triggered when value changes
 * @param selected - Currently selected item/date
 * @param format - format prop
 * @param disabled - Whether component is disabled
 * @param mode - "date" (default) or "time"
 */
const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>((props, ref) => {

    const {
        icon,
        mode = "date",
        defaultValue,
        dateValue,
        minDate,
        maxDate,
        range,
        defaultRangeValue,
        rangeValue,
        disabledDates,
        disableQuickOptions,
        displayFormat,
        value,
        size,
        variant,
        numeric,
        type,
        placeholder,
        onDateChange,
        onRangeChange,
        onConfirm,
        name,
        selectYear = true,
        use12Hours = false,
        showSeconds = false,
        minuteStep = 1,
        ...pops
    } = props
    
    const safeMinuteStep = Math.max(1, Math.min(60, Math.floor(minuteStep || 1)));

    const form = useFormActions()
    const error = useFormFieldError(name)
    const formValue = useFormFieldValue(name)
    const inForm = Boolean(name && form?.setFieldValue)
    
    // Helper to parse form value if provided
    // Try multiple formats: ISO, DD/M/YYYY, DD/MM/YYYY
    const parseFormValue = useCallback((val: unknown): Date | null => {
        if (!val) return null;
        if (val instanceof Date) return isValid(val) ? val : null;
        if (typeof val === 'string') {
            const trimmed = val.trim();
            if (!trimmed) return null;
            // Try ISO format first
            let parsed = parseISO(trimmed);
            if (isValid(parsed)) return parsed;
            
            // Try common date formats
            const baseDate = new Date(2000, 0, 1);
            parsed = parse(trimmed, 'dd/M/yyyy', baseDate);
            if (isValid(parsed)) return parsed;
            
            parsed = parse(trimmed, 'dd/MM/yyyy', baseDate);
            if (isValid(parsed)) return parsed;
            
            parsed = parse(trimmed, 'dd-MM-yyyy', baseDate);
            if (isValid(parsed)) return parsed;
            
            parsed = parse(trimmed, 'MM/dd/yyyy', baseDate);
            if (isValid(parsed)) return parsed;
            
            return null;
        }
        return null;
    }, []);

    const parseRangeValue = useCallback((val: unknown): CalendarRangeValue | null => {
        if (typeof val === "object" && val !== null && ("start" in val || "end" in val)) {
            const obj = val as { start?: unknown; end?: unknown };
            return {
                start: parseFormValue(obj.start),
                end: parseFormValue(obj.end),
            };
        }
        return null;
    }, [parseFormValue]);

    const sanitizeDate = useCallback((d?: Date | null): Date | null => {
        return d && isValid(d) ? d : null;
    }, []);

    const sanitizeRange = useCallback((r?: CalendarRangeValue): CalendarRangeValue => ({
        start: r?.start && isValid(r.start) ? r.start : null,
        end: r?.end && isValid(r.end) ? r.end : null,
    }), []);
    
    const [ choosing, setChoosing ] = useState(false);
    const [ currentDate, setCurrentDate ] = useState<Date | null>(() => {
        if (dateValue !== undefined) return sanitizeDate(dateValue);
        if (inForm && formValue !== undefined && !(range && mode === "date")) {
            return parseFormValue(formValue) ?? sanitizeDate(defaultValue);
        }
        return sanitizeDate(defaultValue);
    });
    const [ currentRange, setCurrentRange ] = useState<CalendarRangeValue>(() => {
        if (rangeValue !== undefined) return sanitizeRange(rangeValue);
        if (inForm && formValue !== undefined && range && mode === "date") {
            const parsedRange = parseRangeValue(formValue);
            if (parsedRange) return parsedRange;
        }
        if (defaultRangeValue !== undefined) return sanitizeRange(defaultRangeValue);
        return { start: null, end: null };
    });
    const {
        style,
        className,
        rest
    } = useBase<"input">(pops)
    const _input = useRef<HTMLInputElement>(null);
    const _pop = useRef<HTMLDivElement>(null);
    const prevFormValueRef = useRef<unknown>(formValue);
    const { variant: themeVariant } = useTheme(true)!

    const {
        ref: restRef,
        onFocus: restOnFocus,
        onClick: restOnClick,
        onKeyDown: restOnKeyDown,
        onInput: restOnInput,
        onChange: restOnChange,
        readOnly: restReadOnly,
        ...inputRest
    } = rest as typeof rest & {
        ref?: Ref<HTMLInputElement>;
    };

    const setInputRef = useCallback((node: HTMLInputElement | null) => {
        _input.current = node;
        if (typeof ref === "function") {
            ref(node);
        } else if (ref) {
            (ref as MutableRefObject<HTMLInputElement | null>).current = node;
        }
        if (typeof restRef === "function") {
            restRef(node);
        } else if (restRef) {
            (restRef as MutableRefObject<HTMLInputElement | null>).current = node;
        }
    }, [ref, restRef]);

    useEffect(() => {
        if (typeof dateValue !== "undefined") {
            const nextDate = sanitizeDate(dateValue);
            setCurrentDate(prev => {
                if (prev?.getTime() !== nextDate?.getTime()) {
                    return nextDate;
                }
                return prev;
            });
        }
    }, [dateValue, sanitizeDate]);

    // Sync form value to state when form initializes, updates, or resets
    useEffect(() => {
        const prevVal = prevFormValueRef.current;
        prevFormValueRef.current = formValue;

        if (!inForm) return;

        const isEmptyReset = formValue === null || formValue === "" || (formValue === undefined && prevVal !== undefined);

        if (range && mode === "date") {
            if (isEmptyReset) {
                setCurrentRange(prev => (prev.start === null && prev.end === null) ? prev : { start: null, end: null });
                return;
            }
            const parsedRange = parseRangeValue(formValue);
            if (parsedRange) {
                setCurrentRange(prev => {
                    if (prev.start?.getTime() === parsedRange.start?.getTime() && prev.end?.getTime() === parsedRange.end?.getTime()) {
                        return prev;
                    }
                    return parsedRange;
                });
            }
            return;
        }

        if (isEmptyReset) {
            setCurrentDate(prev => prev === null ? prev : null);
            return;
        }

        if (formValue !== undefined) {
            const parsed = parseFormValue(formValue);
            if (parsed) {
                setCurrentDate(prev => {
                    if (prev?.getTime() !== parsed.getTime()) {
                        return parsed;
                    }
                    return prev;
                });
            }
        }
    }, [inForm, formValue, range, mode, parseFormValue, parseRangeValue]);

    useEffect(() => {
        if (typeof rangeValue !== "undefined") {
            const nextRange = sanitizeRange(rangeValue);
            setCurrentRange(prev => {
                if (prev.start?.getTime() === nextRange.start?.getTime() && prev.end?.getTime() === nextRange.end?.getTime()) {
                    return prev;
                }
                return nextRange;
            });
        }
    }, [rangeValue, sanitizeRange]);

    // Time mode state (deterministic on SSR; hydrated with live time on open)
    const [tempHour, setTempHour] = useState<number>(() => {
        const validCurrent = currentDate && isValid(currentDate) ? currentDate : null;
        if (!validCurrent) return use12Hours ? 12 : 0;
        const hour = validCurrent.getHours();
        if (use12Hours) {
            return hour === 0 ? 12 : (hour > 12 ? hour - 12 : hour);
        }
        return hour;
    });
    const [tempMinute, setTempMinute] = useState<number>(() => {
        const validCurrent = currentDate && isValid(currentDate) ? currentDate : null;
        return validCurrent ? validCurrent.getMinutes() : 0;
    });
    const [tempSecond, setTempSecond] = useState<number>(() => {
        const validCurrent = currentDate && isValid(currentDate) ? currentDate : null;
        return validCurrent ? validCurrent.getSeconds() : 0;
    });
    const [tempPeriod, setTempPeriod] = useState<"AM" | "PM">(() => {
        const validCurrent = currentDate && isValid(currentDate) ? currentDate : null;
        if (!validCurrent) return "AM";
        return validCurrent.getHours() < 12 ? "AM" : "PM";
    });

    const handleInput: InputEventHandler<HTMLInputElement> = useCallback((event) => {
        if (numeric) {
            event.currentTarget.value = event.currentTarget.value.replace(/[^0-9.]/g, '').replace(/(\..*?)\..*/g, '$1');
        }
        restOnInput?.(event);
    }, [numeric, restOnInput]);

    const openChooser = useCallback(() => {
        // Initialize temp values with current time or now for time mode
        if (mode === "time") {
            const validCurrent = currentDate && isValid(currentDate) ? currentDate : null;
            const now = new Date();
            const baseHour = validCurrent ? validCurrent.getHours() : now.getHours();
            const baseMinute = validCurrent ? validCurrent.getMinutes() : now.getMinutes();
            const baseSecond = validCurrent ? validCurrent.getSeconds() : 0;
            
            // For 12-hour format, convert 24-hour to 12-hour display
            if (use12Hours) {
                const displayHour = baseHour === 0 ? 12 : (baseHour > 12 ? baseHour - 12 : baseHour);
                setTempHour(displayHour);
                setTempPeriod(baseHour < 12 ? "AM" : "PM");
            } else {
                setTempHour(baseHour);
            }
            
            // Round minute to nearest valid step if needed
            const validMinute = Math.round(baseMinute / safeMinuteStep) * safeMinuteStep;
            setTempMinute(validMinute >= 60 ? 0 : validMinute);
            
            setTempSecond(baseSecond);
        }
        setChoosing(true);
    }, [mode, currentDate, use12Hours, safeMinuteStep]);

    const handleFocus: FocusEventHandler<HTMLInputElement> = useCallback((event) => {
        openChooser();
        restOnFocus?.(event);
    }, [openChooser, restOnFocus]);

    const handleClick: MouseEventHandler<HTMLInputElement> = useCallback((event) => {
        openChooser();
        restOnClick?.(event);
    }, [openChooser, restOnClick]);

    const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = useCallback((e) => {
        if (e.key === `Enter`) {
            onConfirm?.(e.currentTarget.value);
        }
        restOnKeyDown?.(e);
    }, [onConfirm, restOnKeyDown]);

    // Generate hour options for time mode
    const hourOptions = useMemo(() => {
        if (mode !== "time") return [];
        const hours = [];
        const maxH = use12Hours ? 12 : 23;
        const minH = use12Hours ? 1 : 0;
        for (let h = minH; h <= maxH; h++) {
            hours.push(h);
        }
        return hours;
    }, [mode, use12Hours]);

    // Generate minute options for time mode
    const minuteOptions = useMemo(() => {
        if (mode !== "time") return [];
        const minutes = [];
        for (let m = 0; m < 60; m += safeMinuteStep) {
            minutes.push(m);
        }
        return minutes;
    }, [mode, safeMinuteStep]);

    // Generate second options for time mode
    const secondOptions = useMemo(() => {
        if (mode !== "time" || !showSeconds) return [];
        const seconds = [];
        for (let s = 0; s < 60; s++) {
            seconds.push(s);
        }
        return seconds;
    }, [mode, showSeconds]);

    const handleTimeConfirm = useCallback(() => {
        let finalHour = tempHour;
        
        // Convert 12-hour to 24-hour if needed
        if (use12Hours) {
            if (tempPeriod === "PM" && tempHour !== 12) {
                finalHour = tempHour + 12;
            } else if (tempPeriod === "AM" && tempHour === 12) {
                finalHour = 0;
            }
        }
        
        const newDate = new Date();
        newDate.setHours(finalHour, tempMinute, showSeconds ? tempSecond : 0, 0);
        
        setCurrentDate(newDate);
        onDateChange?.(newDate);
        
        // Update form value
        if (inForm && name && isValid(newDate)) {
            form?.setFieldValue?.(name, newDate.toISOString());
        }
        
        setChoosing(false);
    }, [tempHour, tempMinute, tempSecond, tempPeriod, use12Hours, showSeconds, onDateChange, inForm, name, form]);

    const handleTimeCancel = useCallback(() => {
        setChoosing(false);
    }, []);

    const dateFormat = displayFormat || (mode === "time" 
        ? (use12Hours ? (showSeconds ? `hh:mm:ss a` : `hh:mm a`) : (showSeconds ? `HH:mm:ss` : `HH:mm`))
        : `EEE, MMM d, yyy hh:mm a`);

    const inputValue = useMemo(() => {
        if (range && mode === "date") {
            const start = currentRange.start && isValid(currentRange.start) ? currentRange.start : null;
            const end = currentRange.end && isValid(currentRange.end) ? currentRange.end : null;
            if (start && end) {
                return `${format(start, dateFormat)} - ${format(end, dateFormat)}`;
            }
            if (start) {
                return `${format(start, dateFormat)} - ...`;
            }
            return value || ``;
        }

        return currentDate && isValid(currentDate) ? format(currentDate, dateFormat) : (value || ``);
    }, [currentDate, currentRange, dateFormat, range, value, mode]);

    const inputPlaceholder = useMemo(() => {
        if (placeholder) return placeholder;
        if (mode === "time") {
            return use12Hours
                ? (showSeconds ? "hh:mm:ss AM" : "hh:mm AM")
                : (showSeconds ? "HH:mm:ss" : "HH:mm");
        }
        if (range && mode === "date") {
            return "Select date range";
        }
        return "Select date";
    }, [placeholder, range, mode, use12Hours, showSeconds]);

    const iconSvg = mode === "time" ? SVGIcons.clock : SVGIcons.calendar;
    const isReadOnly = mode === "time" ? true : (restReadOnly ?? !restOnChange);

    const trigger = useMemo(() => <Box 
        as={`--date-picker --${variant || themeVariant || Variant.Medium} rel flex aic ${className}${error ? ` --has-error` : ``}`} 
        data-value={currentDate && isValid(currentDate) ? currentDate.toISOString() : ``} >
        { icon ? `string` === typeof icon ? <Icon as={`mr:10 c:#666`} name={icon} /> : icon : <Span as={`--date-picker-icon flex aic jcc`}>{iconSvg}</Span> }
        <input
            {...inputRest}
            name={name}
            ref={setInputRef}
            value={inputValue}
            className={`--input --${variant || themeVariant || Variant.Medium} flex`.trim()}
            style={style}
            onFocus={handleFocus}
            onClick={handleClick}
            onInput={handleInput}
            onChange={restOnChange}
            placeholder={inputPlaceholder}
            readOnly={isReadOnly}
            onKeyDown={handleKeyDown}
            autoComplete="off" />
    </Box>, [className, currentDate, handleFocus, handleClick, handleInput, handleKeyDown, icon, inputPlaceholder, inputRest, inputValue, isReadOnly, restOnChange, setInputRef, style, themeVariant, variant, error, name, iconSvg])

    const { root, canUseDocument, floatingRef, floatingStyle } = useAnchor(trigger, '--date-picker-anchor', {
        open: choosing,
        autoFlip: true,
        preferredPlacement: 'bottom',
        margin: 10,
    })

    useEffect(() => {
        if (typeof document === "undefined") return;
        const handleClickOutside = (e: MouseEvent) => {
            
            const target = e.target as Node;

            const clickedInsideInput = _input.current?.contains(target);
            const clickedInsidePop = _pop.current?.contains(target);

            if (!clickedInsideInput && !clickedInsidePop) {
                setChoosing(false);
            }

        };

        if (choosing) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [choosing]);

    useEffect(() => {
        if (typeof document === "undefined") return;
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape" && choosing) {
                setChoosing(false);
                _input.current?.focus();
            }
        };

        document.addEventListener("keydown", handleEsc);
        return () => document.removeEventListener("keydown", handleEsc);
    }, [choosing]);

    const chooser = <Box 
            aria-hidden={!choosing}
            ref={(node) => {
                _pop.current = node;
                floatingRef.current = node;
            }}
            style={floatingStyle}
            fx={{
                from: { y: 5, opacity: 0 },
                to: { y: 0, opacity: 1 },
                when: choosing,
                duration: .05
            }}
            as={`--date-picker-chooser abs flex ${mode === "time" ? "cols" : "aic"} ${variant ? `--${variant}` : ``}`}>
            {mode === "time" ? (
                <>
                    <Flex gap={10} as={`--time-picker-selector p:12`}>
                        {/* Hour selector */}
                        <Flex cols as={`flex:1`}>
                            <Text as={`tac s:sm mb:8 c:$muted`}>Hour</Text>
                            <Box as={`--time-select-scroll flex cols gap:4`}>
                                {hourOptions.map(h => (
                                    <Button
                                        key={`hour-${h}`}
                                        type="button"
                                        variant={variant || themeVariant || Variant.Small}
                                        onClick={() => setTempHour(h)}
                                        as={[
                                            `--time-select-item`,
                                            `${tempHour === h ? `--time-select-item-selected` : ``}`
                                        ]}>
                                        {h.toString().padStart(2, '0')}
                                    </Button>
                                ))}
                            </Box>
                        </Flex>
                        
                        {/* Minute selector */}
                        <Flex cols as={`flex:1`}>
                            <Text as={`tac s:sm mb:8 c:$muted`}>Minute</Text>
                            <Box as={`--time-select-scroll flex cols gap:4`}>
                                {minuteOptions.map(m => (
                                    <Button
                                        key={`minute-${m}`}
                                        type="button"
                                        variant={variant || themeVariant || Variant.Small}
                                        onClick={() => setTempMinute(m)}
                                        as={[
                                            `--time-select-item`,
                                            `${tempMinute === m ? `--time-select-item-selected` : ``}`
                                        ]}>
                                        {m.toString().padStart(2, '0')}
                                    </Button>
                                ))}
                            </Box>
                        </Flex>
                        
                        {/* Second selector (optional) */}
                        {showSeconds && (
                            <Flex cols as={`flex:1`}>
                                <Text as={`tac s:sm mb:8 c:$muted`}>Second</Text>
                                <Box as={`--time-select-scroll flex cols gap:4`}>
                                    {secondOptions.map(s => (
                                        <Button
                                            key={`second-${s}`}
                                            type="button"
                                            variant={variant || themeVariant || Variant.Small}
                                            onClick={() => setTempSecond(s)}
                                            as={[
                                                `--time-select-item`,
                                                `${tempSecond === s ? `--time-select-item-selected` : ``}`
                                            ]}>
                                            {s.toString().padStart(2, '0')}
                                        </Button>
                                    ))}
                                </Box>
                            </Flex>
                        )}
                        
                        {/* AM/PM selector (for 12-hour format) */}
                        {use12Hours && (
                            <Flex cols as={`--time-select-period`}>
                                <Text as={`tac s:sm mb:8 c:$muted`}>Period</Text>
                                <Box as={`--time-select-scroll flex cols gap:4`}>
                                    {(["AM", "PM"] as const).map(p => (
                                        <Button
                                            key={`period-${p}`}
                                            type="button"
                                            variant={variant || themeVariant || Variant.Small}
                                            onClick={() => setTempPeriod(p)}
                                            as={[
                                                `--time-select-item`,
                                                `${tempPeriod === p ? `--time-select-item-selected` : ``}`
                                            ]}>
                                            {p}
                                        </Button>
                                    ))}
                                </Box>
                            </Flex>
                        )}
                    </Flex>
                    
                    {/* Action buttons for time mode */}
                    <Flex aic jcc gap={8} as={`p:12 pt:0`}>
                        <Button 
                            type="button"
                            kind="subtle" 
                            onClick={handleTimeCancel}
                            variant={variant || themeVariant || Variant.Small}
                            as={`flex:1`}>
                            Cancel
                        </Button>
                        <Button 
                            type="button"
                            kind="solid" 
                            onClick={handleTimeConfirm}
                            variant={variant || themeVariant || Variant.Small}
                            as={`flex:1`}>
                            OK
                        </Button>
                    </Flex>
                </>
            ) : (
                <Calendar 
                    value={currentDate}
                    defaultValue={defaultValue}
                    minDate={minDate}
                    maxDate={maxDate}
                    range={range}
                    name={name}
                    selectYear={selectYear}
                    disableQuickOptions={disableQuickOptions}
                    disabledDates={disabledDates}
                    rangeValue={currentRange}
                    defaultRangeValue={defaultRangeValue}
                    variant={variant || themeVariant || Variant.Medium}
                    onChange={(dt, meta) => {
                        const validDt = dt && isValid(dt) ? dt : null;
                        setCurrentDate(validDt)
                        onDateChange?.(validDt)
                        // Update form value
                        if (inForm && name) {
                            form?.setFieldValue?.(name, validDt ? validDt.toISOString() : null);
                        }
                        if (meta?.source !== "month") {
                            setChoosing(false)
                        }
                    }}
                    onRangeChange={(nextRange) => {
                        const validRange = sanitizeRange(nextRange);
                        setCurrentRange(validRange)
                        onRangeChange?.(validRange)
                        // Update form value
                        if (inForm && name && validRange.start && validRange.end) {
                            form?.setFieldValue?.(name, {
                                start: validRange.start.toISOString(),
                                end: validRange.end.toISOString()
                            });
                        }
                        if (validRange.start && validRange.end) {
                            setChoosing(false)
                        }
                    }} />
            )}
        </Box>

    return <>
        {root}
        {canUseDocument && choosing
            ? createPortal(chooser, document.body)
            : null}
    </>
})

DatePicker.displayName = `Zuz.DatePicker`

export default DatePicker