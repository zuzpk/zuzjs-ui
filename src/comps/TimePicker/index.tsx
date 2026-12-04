"use client";
import { useAnchor } from "@zuzjs/hooks";
import { format } from "date-fns";
import { FocusEvent, forwardRef, KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBase } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { Variant } from "../../types/enums";
import Box from "../Box";
import { useFormActions, useFormFieldError, useFormFieldValue } from "../Form/context";
import Icon from "../Icon";
import Span from "../Span";
import SVGIcons from "../svgicons";
import Text from "../Text";
import Button from "../Button";
import Flex from "../Flex";
import { TimePickerProps, TimePickerValue, TimePickerInputValue } from "./types";

/**
 * TimePicker component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <TimePicker onTimeChange={(time) => console.log(time)} />
 * ```
 *
 * @example
 * // Advanced usage with 12-hour format
 * ```tsx
 * <TimePicker onTimeChange={(time) => console.log(time)} use12Hours showSeconds />
 * ```
 *
 * @example
 * // Using ISO Date string
 * ```tsx
 * <TimePicker defaultValue="2024-01-15T14:30:00" onTimeChange={(time) => console.log(time)} />
 * ```
 *
 * @example
 * // Using Date object
 * ```tsx
 * <TimePicker defaultValue={new Date()} onTimeChange={(time) => console.log(time)} />
 * ```
 * @param onTimeChange - Callback function triggered when time changes
 * @param timeValue - Currently selected time
 * @param use12Hours - Whether to use 12-hour format
 * @param showSeconds - Whether to show seconds
 */
const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>((props, ref) => {

    const {
        icon,
        defaultValue,
        timeValue,
        use12Hours = true,
        showSeconds = false,
        minHour = 0,
        maxHour = 23,
        minuteStep = 1,
        secondStep = 1,
        displayFormat,
        value,
        variant,
        placeholder,
        onTimeChange,
        onConfirm,
        name,
        ...pops
    } = props;

    const safeMinHour = Math.max(0, Math.min(23, Math.floor(minHour)));
    const safeMaxHour = Math.max(safeMinHour, Math.min(23, Math.floor(maxHour)));
    const safeMinuteStep = Math.max(1, Math.floor(minuteStep || 1));
    const safeSecondStep = Math.max(1, Math.floor(secondStep || 1));
    
    const form = useFormActions();
    const error = useFormFieldError(name);
    const formValue = useFormFieldValue(name);
    const inForm = Boolean(name && form?.setFieldValue);
    
    /**
     * Parse various time input formats to TimePickerValue
     * Supports: TimePickerValue object, ISO Date string, Date object
     */
    const parseTimeValue = useCallback((val: unknown): TimePickerValue | null => {
        if (!val) return null;
        
        // Already a TimePickerValue object (but not a Date instance)
        if (typeof val === 'object' && 'hour' in (val as TimePickerValue) && !(val instanceof Date)) {
            const raw = val as TimePickerValue;
            let hour = Number(raw.hour);
            const minute = Number(raw.minute);
            const second = raw.second !== undefined ? Number(raw.second) : 0;
            const period = raw.period?.toUpperCase() as "AM" | "PM" | undefined;

            if (Number.isNaN(hour) || Number.isNaN(minute) || Number.isNaN(second)) return null;

            if (period === "PM" && hour >= 1 && hour < 12) {
                hour += 12;
            } else if (period === "AM" && hour === 12) {
                hour = 0;
            }

            if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
                return null;
            }

            return {
                hour,
                minute,
                second,
                period: use12Hours ? (hour < 12 ? "AM" : "PM") : undefined
            };
        }
        
        // Date object
        if (val instanceof Date) {
            if (isNaN(val.getTime())) return null;
            const hour = val.getHours();
            const minute = val.getMinutes();
            const second = val.getSeconds();
            return {
                hour,
                minute,
                second,
                period: use12Hours ? (hour < 12 ? "AM" : "PM") : undefined
            };
        }
        
        // String parsing (ISO Date string or time string)
        if (typeof val === 'string') {
            // Try parsing as ISO Date string first
            const dateVal = new Date(val);
            if (!isNaN(dateVal.getTime())) {
                const hour = dateVal.getHours();
                const minute = dateVal.getMinutes();
                const second = dateVal.getSeconds();
                return {
                    hour,
                    minute,
                    second,
                    period: use12Hours ? (hour < 12 ? "AM" : "PM") : undefined
                };
            }
            
            // Parse format like "HH:mm" or "HH:mm:ss" or "HH:mm AM/PM"
            const match = val.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
            if (match) {
                let hour = parseInt(match[1], 10);
                const minute = parseInt(match[2], 10);
                const second = match[3] ? parseInt(match[3], 10) : 0;
                const period = match[4]?.toUpperCase() as "AM" | "PM" | undefined;
                
                // Convert 12-hour to 24-hour if needed
                if (period) {
                    if (hour < 1 || hour > 12) return null;
                    if (period === "PM" && hour !== 12) {
                        hour += 12;
                    } else if (period === "AM" && hour === 12) {
                        hour = 0;
                    }
                }

                if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
                    return null;
                }
                
                return { hour, minute, second, period: use12Hours ? (hour < 12 ? "AM" : "PM") : undefined };
            }
        }
        return null;
    }, [use12Hours]);
    
    /**
     * Normalize input value to TimePickerValue
     */
    const normalizeTimeValue = useCallback((val: TimePickerInputValue | null | undefined): TimePickerValue | null => {
        return parseTimeValue(val);
    }, [parseTimeValue]);
    
    const [ choosing, setChoosing ] = useState(false);
    const [ currentTime, setCurrentTime ] = useState<TimePickerValue | null>(() => {
        if (timeValue !== undefined) return normalizeTimeValue(timeValue) ?? null;
        if (inForm && formValue) return parseTimeValue(formValue) ?? normalizeTimeValue(defaultValue) ?? null;
        return normalizeTimeValue(defaultValue) ?? null;
    });
    const currentTimeRef = useRef<TimePickerValue | null>(currentTime);
    currentTimeRef.current = currentTime;
    
    // Helper to get display hour (converts 24h to 12h for display)
    const getDisplayHour = useCallback((hour: number): number => {
        if (use12Hours) {
            return hour === 0 ? 12 : (hour > 12 ? hour - 12 : hour);
        }
        return hour;
    }, [use12Hours]);
    
    // Deterministic SSR-safe initial temp selection state
    const [tempHour, setTempHour] = useState<number>(() => {
        const hour = currentTime?.hour ?? safeMinHour;
        return getDisplayHour(hour);
    });
    const [tempMinute, setTempMinute] = useState<number>(() => currentTime?.minute ?? 0);
    const [tempSecond, setTempSecond] = useState<number>(() => currentTime?.second ?? 0);
    const [tempPeriod, setTempPeriod] = useState<"AM" | "PM">(() => {
        const hour = currentTime?.hour ?? safeMinHour;
        return hour < 12 ? "AM" : "PM";
    });
    
    const {
        style,
        className,
        rest
    } = useBase<"input">(pops);
    const {
        onFocus: restOnFocus,
        onKeyDown: restOnKeyDown,
        ...inputRest
    } = rest;

    const _container = useRef<HTMLDivElement>(null);
    const _input = useRef<HTMLInputElement>(null);
    const _pop = useRef<HTMLDivElement>(null);
    const suppressNextFocusRef = useRef(false);
    const { variant: themeVariant } = useTheme(true)!;

    const mergedInputRef = useCallback((node: HTMLInputElement | null) => {
        _input.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as any).current = node;
    }, [ref]);

    useEffect(() => {
        if (typeof timeValue !== "undefined") {
            const normalized = normalizeTimeValue(timeValue);
            const prev = currentTimeRef.current;
            if (prev?.hour !== normalized?.hour || prev?.minute !== normalized?.minute || prev?.second !== normalized?.second) {
                setCurrentTime(normalized);
                onTimeChange?.(normalized);
            }
        }
    }, [timeValue, normalizeTimeValue, onTimeChange]);

    // Sync form value to state when form initializes or updates
    useEffect(() => {
        if (inForm && formValue !== undefined && formValue !== null) {
            const parsed = parseTimeValue(formValue);
            const prev = currentTimeRef.current;
            if (parsed && (prev?.hour !== parsed.hour || prev?.minute !== parsed.minute || prev?.second !== parsed.second)) {
                setCurrentTime(parsed);
                onTimeChange?.(parsed);
            }
        }
    }, [inForm, formValue, parseTimeValue, onTimeChange]);

    const handleFocus = useCallback((e: FocusEvent<HTMLInputElement>) => {
        restOnFocus?.(e);
        if (suppressNextFocusRef.current) {
            suppressNextFocusRef.current = false;
            return;
        }

        // Initialize temp values with current time or now (clamped to minHour..maxHour)
        const now = new Date();
        const rawHour = currentTime?.hour ?? now.getHours();
        const baseHour = Math.max(safeMinHour, Math.min(safeMaxHour, rawHour));
        const baseMinute = currentTime?.minute ?? now.getMinutes();
        const baseSecond = currentTime?.second ?? 0;
        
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
        
        // Round second to nearest valid step if needed
        const validSecond = Math.round(baseSecond / safeSecondStep) * safeSecondStep;
        setTempSecond(validSecond >= 60 ? 0 : validSecond);
        
        setChoosing(true);
    }, [currentTime, restOnFocus, safeMaxHour, safeMinHour, safeMinuteStep, safeSecondStep, use12Hours]);

    const timeFormat = displayFormat || (use12Hours 
        ? (showSeconds ? "hh:mm:ss a" : "hh:mm a") 
        : (showSeconds ? "HH:mm:ss" : "HH:mm"));

    const inputValue = useMemo(() => {
        if (!currentTime) return value || ``;
        
        // Deterministic date base (time components only)
        const date = new Date(2000, 0, 1, currentTime.hour, currentTime.minute, currentTime.second || 0);
        return format(date, timeFormat);
    }, [currentTime, timeFormat, value]);

    const inputPlaceholder = useMemo(() => {
        if (placeholder) return placeholder;
        if (displayFormat) return displayFormat;
        return use12Hours
            ? (showSeconds ? "hh:mm:ss am" : "hh:mm am")
            : (showSeconds ? "HH:mm:ss" : "HH:mm");
    }, [placeholder, displayFormat, use12Hours, showSeconds]);

    const availablePeriods = useMemo(() => {
        const periods: ("AM" | "PM")[] = [];
        if (safeMinHour < 12) periods.push("AM");
        if (safeMaxHour >= 12) periods.push("PM");
        return periods.length ? periods : (["AM", "PM"] as ("AM" | "PM")[]);
    }, [safeMinHour, safeMaxHour]);

    // Generate hour options respecting minHour/maxHour in both 12h and 24h modes
    const hourOptions = useMemo(() => {
        const hours: number[] = [];
        if (use12Hours) {
            for (let h = 1; h <= 12; h++) {
                const h24 = tempPeriod === "PM" ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
                if (h24 >= safeMinHour && h24 <= safeMaxHour) {
                    hours.push(h);
                }
            }
        } else {
            for (let h = safeMinHour; h <= safeMaxHour; h++) {
                hours.push(h);
            }
        }
        return hours;
    }, [use12Hours, safeMinHour, safeMaxHour, tempPeriod]);

    // Keep tempHour valid when switching AM/PM under minHour/maxHour constraints
    useEffect(() => {
        if (hourOptions.length > 0 && !hourOptions.includes(tempHour)) {
            setTempHour(hourOptions[0]);
        }
    }, [hourOptions, tempHour]);

    // Generate minute options
    const minuteOptions = useMemo(() => {
        const minutes: number[] = [];
        for (let m = 0; m < 60; m += safeMinuteStep) {
            minutes.push(m);
        }
        return minutes;
    }, [safeMinuteStep]);

    // Generate second options
    const secondOptions = useMemo(() => {
        const seconds: number[] = [];
        for (let s = 0; s < 60; s += safeSecondStep) {
            seconds.push(s);
        }
        return seconds;
    }, [safeSecondStep]);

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

        finalHour = Math.max(safeMinHour, Math.min(safeMaxHour, finalHour));
        
        const newTime: TimePickerValue = {
            hour: finalHour,
            minute: tempMinute,
            second: showSeconds ? tempSecond : 0,
            period: use12Hours ? (finalHour < 12 ? "AM" : "PM") : undefined
        };
        
        setCurrentTime(newTime);
        onTimeChange?.(newTime);
        
        // Update form value
        if (inForm && name) {
            const date = new Date(2000, 0, 1, newTime.hour, newTime.minute, newTime.second || 0);
            form?.setFieldValue?.(name, format(date, "HH:mm:ss"));
        }
        
        setChoosing(false);
    }, [tempHour, tempMinute, tempSecond, tempPeriod, use12Hours, showSeconds, safeMinHour, safeMaxHour, onTimeChange, inForm, name, form]);

    const handleTimeCancel = useCallback(() => {
        setChoosing(false);
    }, []);

    const handleKeyDown = useCallback((e: ReactKeyboardEvent<HTMLInputElement>) => {
        if (e.key === `Enter`) {
            onConfirm?.(e.currentTarget.value);
        }
        restOnKeyDown?.(e);
    }, [onConfirm, restOnKeyDown]);

    const trigger = useMemo(() => <Box 
        ref={_container}
        as={`--time-picker --${variant || themeVariant || Variant.Medium} rel flex aic ${className}${error ? ` --has-error` : ``}`}
        data-value={currentTime ? `${currentTime.hour.toString().padStart(2, '0')}:${currentTime.minute.toString().padStart(2, '0')}${currentTime.second !== undefined ? ':' + currentTime.second.toString().padStart(2, '0') : ''}` : ``} >
        { icon ? `string` === typeof icon ? <Icon as={`mr:10 c:#666`} name={icon} /> : icon : <Span as={`--time-picker-icon flex aic jcc`}>{SVGIcons.clock}</Span> }
        <input
            name={name}
            ref={mergedInputRef}
            value={inputValue}
            className={`--input --${variant || themeVariant || Variant.Medium} flex`.trim()}
            style={style}
            placeholder={inputPlaceholder}
            readOnly
            aria-expanded={choosing}
            aria-haspopup="dialog"
            {...inputRest}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            autoComplete="off" />
    </Box>, [choosing, className, currentTime, error, handleFocus, handleKeyDown, icon, inputPlaceholder, inputRest, inputValue, mergedInputRef, name, style, themeVariant, variant]);

    const { root, canUseDocument, floatingRef, floatingStyle } = useAnchor(trigger, '--time-picker-anchor', {
        open: choosing,
        autoFlip: true,
        preferredPlacement: 'bottom',
        margin: 10,
    });

    useEffect(() => {
        if (!choosing || typeof document === "undefined") return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            const clickedInsideContainer = _container.current?.contains(target);
            const clickedInsidePop = _pop.current?.contains(target);

            if (!clickedInsideContainer && !clickedInsidePop) {
                setChoosing(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [choosing]);

    useEffect(() => {
        if (!choosing || typeof document === "undefined") return;
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                suppressNextFocusRef.current = true;
                setChoosing(false);
                _input.current?.focus();
            }
        };

        document.addEventListener("keydown", handleEsc);
        return () => document.removeEventListener("keydown", handleEsc);
    }, [choosing]);

    const chooser = <Flex cols
            role="dialog"
            aria-label="Choose time"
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
            as={`--time-picker-chooser abs --${variant || themeVariant || Variant.Medium}`}>
            <Flex as={`--time-picker-selector p:12`}>
                {/* Hour selector */}
                <Flex cols as={`flex:1`}>
                    <Text as={`--time-picker-section-head tac s:sm mb:8 c:$muted`}>Hour</Text>
                    <Box as={`--time-picker-scrollable flex cols gap:4`}>
                        {hourOptions.map(h => (
                            <Button
                                key={`hour-${h}`}
                                type="button"
                                variant={variant || themeVariant || Variant.Small}
                                onClick={() => setTempHour(h)}
                                kind={tempHour === h ? `solid` : `ghost`}
                                as={[
                                    `--time-picker-item`,
                                    `${tempHour === h ? `--time-picker-item-selected` : ``}`
                                ]}>
                                {h.toString().padStart(2, '0')}
                            </Button>
                        ))}
                    </Box>
                </Flex>
                
                {/* Minute selector */}
                <Flex cols as={`flex:1`}>
                    <Text as={`--time-picker-section-head tac s:sm mb:8 c:$muted`}>Minute</Text>
                    <Box as={`--time-picker-scrollable flex cols gap:4`}>
                        {minuteOptions.map(m => (
                            <Button
                                key={`minute-${m}`}
                                type="button"
                                variant={variant || themeVariant || Variant.Small}
                                onClick={() => setTempMinute(m)}
                                kind={tempMinute === m ? `solid` : `ghost`}
                                as={[
                                    `--time-picker-item`,
                                    `${tempMinute === m ? `--time-picker-item-selected` : ``}`
                                ]}>
                                {m.toString().padStart(2, '0')}
                            </Button>
                        ))}
                    </Box>
                </Flex>
                
                {/* Second selector (optional) */}
                {showSeconds && (
                    <Flex cols as={`flex:1`}>
                        <Text as={`--time-picker-section-head tac s:sm mb:8 c:$muted`}>Second</Text>
                        <Box as={`--time-picker-scrollable flex cols gap:4`}>
                            {secondOptions.map(s => (
                                <Button
                                    key={`second-${s}`}
                                    type="button"
                                    variant={variant || themeVariant || Variant.Small}
                                    onClick={() => setTempSecond(s)}
                                    kind={tempSecond === s ? `solid` : `ghost`}
                                    as={[
                                        `--time-picker-item`,
                                        `${tempSecond === s ? `--time-picker-item-selected` : ``}`
                                    ]}>
                                    {s.toString().padStart(2, '0')}
                                </Button>
                            ))}
                        </Box>
                    </Flex>
                )}
                
                {/* AM/PM selector (for 12-hour format) */}
                {use12Hours && (
                    <Flex cols as={`--time-picker-period`}>
                        <Text as={`--time-picker-section-head tac s:sm mb:8 c:$muted`}>Period</Text>
                        <Box as={`--time-picker-scrollable flex cols gap:4`}>
                            {availablePeriods.map(p => (
                                <Button
                                    key={`period-${p}`}
                                    type="button"
                                    variant={variant || themeVariant || Variant.Small}
                                    onClick={() => setTempPeriod(p)}
                                    kind={tempPeriod === p ? `solid` : `ghost`}
                                    as={[
                                        `--time-picker-item`,
                                        `${tempPeriod === p ? `--time-picker-item-selected` : ``}`
                                    ]}>
                                    {p}
                                </Button>
                            ))}
                        </Box>
                    </Flex>
                )}
            </Flex>
            
            {/* Action buttons */}
            <Flex aic jcc gap={8} as={`--timepicker-footer p:12 pt:0`}>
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
        </Flex>;

    return <>
        {root}
        {canUseDocument && choosing
            ? createPortal(chooser, document.body)
            : null}
    </>;
});

TimePicker.displayName = `Zuz.TimePicker`;

export default TimePicker;
