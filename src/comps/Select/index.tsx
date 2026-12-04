"use client"
import { useAnchor, useDebounce } from "@zuzjs/hooks";
import { ChangeEvent, ReactElement, Ref, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBase } from "../../hooks";
import { useTheme } from "../../hooks/useColorScheme";
import { Variant } from "../../types";
import Box from "../Box";
import Button from "../Button";
import Flex from "../Flex";
import { useFormActions, useFormFieldError, useFormFieldValue } from "../Form/context";
import Icon from "../Icon";
import Input from "../Input";
import Search from "../Search";
import { SearchHandler } from "../Search/types";
import SVGIcons from "../svgicons";
import Text from "../Text";
import OptionGroupHead from "./groupHead";
import OptionItem from "./optionItem";
import type { Option, SelectEditableProps, SelectHandler, SelectInternalProps, SelectMultipleProps, SelectPrimitive, SelectSingleProps, SelectTokenizerProps, SelectValue } from "./types";

const SELECT_OPEN_EVENT = "zuz-select-open";

type SelectPublicProps = SelectSingleProps | SelectEditableProps | SelectMultipleProps | SelectTokenizerProps

type SelectComponent = {
    (props: SelectSingleProps & { ref?: Ref<SelectHandler> }): ReactElement
    (props: SelectEditableProps & { ref?: Ref<SelectHandler> }): ReactElement
    (props: SelectMultipleProps & { ref?: Ref<SelectHandler> }): ReactElement
    (props: SelectTokenizerProps & { ref?: Ref<SelectHandler> }): ReactElement
    displayName?: string
}

/**
 * Select component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Select options={[{ label: "Option 1", value: "1" }]} onChange={(val) => console.log(val)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Select options={[{ label: "Red", value: "red" }, { label: "Blue", value: "blue" }]} multiple searchable onSelect={(item) => {}} />
 * ```
 * @param options - Array of available options
 * @param onChange - Callback function triggered when value changes
 * @param multiple - multiple prop
 * @param searchable - searchable prop
 * @param onSelect - Callback function triggered on selection
 */
const Select = (({
    ref,
    ...props
} : SelectInternalProps & {
    ref?: Ref<SelectHandler>
}) => {

    const {
        selected,
        options,
        label,
        name,
        kind = `solid`,
        variant,
        searchVariant,
        search: withSearch,
        searchPlaceholder,
        maxHeight,
        arrowDownIcon = SVGIcons.arrowDown,
        arrowUpIcon = SVGIcons.arrowUp,
        expanded,
        multiple,
        tokenizer,
        wrapTokens,
        disabled,
        checkIcon,
        closeIcon,
        forceExpandSubOptions,
        render: renderOption,
        editable,
        editablePlaceholder,
        onChange,
        required,
        with: withProp,
        ...pops
    } = props

    const form = useFormActions()
    const inForm = Boolean(name && form?.setFieldValue)
    const error = useFormFieldError(name)
    const formValue = useFormFieldValue(name)
    const supportsManualInput = editable === true && multiple !== true && tokenizer !== true
    
    const isPrimitiveValue = (val: unknown): val is SelectPrimitive => {
        return typeof val === "string" || typeof val === "number"
    }

    const isOptionValue = (val: unknown): val is Option => {
        return typeof val === "object" && val !== null && !Array.isArray(val) && "value" in val && "label" in val
    }

    const findOption = (val: SelectPrimitive, list: Option[] = options): Option | undefined => {
        for (const o of list) {
            if (String(o.value) === String(val)) return o
            if (o.subOptions && o.subOptions.length > 0) {
                const nested = findOption(val, o.subOptions)
                if (nested) return nested
            }
        }
        return undefined
    }

    const normalizeValue = (val: unknown): Option | Option[] | string | null => {
        if (val === undefined || val === null) return null
        if (supportsManualInput && val === "") return ""

        if (multiple || tokenizer) {
            const arr = Array.isArray(val) ? val : [val]
            return arr
                .map(item => isPrimitiveValue(item) ? findOption(item) : item)
                .filter((item): item is Option => isOptionValue(item))
        }

        if (isPrimitiveValue(val)) {
            const matched = findOption(val)
            if (matched) return matched
            return supportsManualInput ? String(val) : null
        }

        return isOptionValue(val) ? val : null
    }

    const getInitialValue = () => {
        if (selected !== undefined) return normalizeValue(selected)
        const defaultOption = options.find(o => String(o.value) === "-1")
        if (defaultOption) return defaultOption
        return supportsManualInput ? "" : null
    }

    const serializeValue = (nextValue: Option | Option[] | string | null) => {
        if (Array.isArray(nextValue)) return nextValue.map(v => v.value)
        if (isOptionValue(nextValue)) return nextValue.value
        return nextValue
    }

    const [ internalValue, setValue ] = useState<Option | Option[] | string | null>(() => getInitialValue())
    const [ choosing, setChoosing ] = useState(false)
    const [ activeIndex, setActiveIndex ] = useState(-1)
    const [ query, setQuery ] = useState<string | null>(null)
    const [ expandedSubtrees, setExpandedSubtrees ] = useState<Set<string>>(new Set())
    const [ optionsMinWidth, setOptionsMinWidth ] = useState<number | undefined>(undefined)
    const _container = useRef<HTMLDivElement>(null)
    const _search = useRef<SearchHandler>(null)
    const _pop = useRef<HTMLDivElement>(null)
    const _did = useId()
    const _id = useMemo(() => name || _did, [name, _did])
    const listboxId = `${_did}-listbox`
    const { variant: themeVariant } = useTheme(true)!

    const crossIcon = closeIcon ?
        typeof closeIcon === "string" ? <Icon name={closeIcon} />
            : closeIcon
                : SVGIcons.close

    const {
        className,
        style,
        rest
    } = useBase(pops, undefined)

    const {
        onClick: _baseOnClick,
        ...forwardedRest
    } = (rest || {}) as typeof rest & {
        onClick?: unknown
    }

    const value = useMemo(() => {
        if (formValue !== undefined) return normalizeValue(formValue)
        return internalValue
    }, [formValue, internalValue, options, supportsManualInput, multiple, tokenizer])

    const currentOption = useMemo(() => {
        if (!value || Array.isArray(value) || !isOptionValue(value)) return undefined
        return value
    }, [value])

    const editableValue = useMemo(() => {
        if (!supportsManualInput) return ""
        if (isOptionValue(value)) return String(value.value ?? "")
        if (isPrimitiveValue(value)) return String(value)
        return ""
    }, [supportsManualInput, value])

    const [ editableText, setEditableText ] = useState(editableValue)

    useEffect(() => {
        setEditableText(editableValue)
    }, [editableValue])

    const isSelected = (o: Option) => {
        if (Array.isArray(value)) return value.some(v => v.value === o.value)
        if (isOptionValue(value)) return value.value === o.value
        if (supportsManualInput && isPrimitiveValue(value)) return String(value) === String(o.value)
        return false
    }

    const updateStoredValue = (nextValue: Option | Option[] | string | null) => {
        if (inForm && form?.setFieldValue && name) {
            form.setFieldValue(name, serializeValue(nextValue))
            return
        }

        setValue(nextValue)
    }

    const emitChange = (nextValue: Option | Option[] | string) => {
        onChange?.(
            editable === true &&
            isOptionValue(nextValue) ? String(nextValue.value) :
                nextValue
        )
    }

    const updateValue = (o: Option) => {

        if (disabled || o.disabled) return

        if (multiple || tokenizer) {
            const current = Array.isArray(value) ? value : []
            const exists = current.find(v => v.value === o.value)
            const nextValue = exists
                ? current.filter(v => v.value !== o.value)
                : [...current, o]

            updateStoredValue(nextValue)
            emitChange(nextValue)
            return
        }

        updateStoredValue(o)
        if (supportsManualInput) {
            setEditableText(String(o.value ?? ""))
        }
        setChoosing(false)
        emitChange(o)
    }

    const commitManualInputValue = (nextRawValue: string) => {
        const matchedOption = nextRawValue === "" ? null : findOption(nextRawValue)
        const nextValue = matchedOption ? matchedOption.value : nextRawValue

        updateStoredValue(nextValue as string)
        emitChange(nextValue as string)
    }

    const removeToken = (e: React.MouseEvent, o: Option) => {
        e.stopPropagation()
        if (disabled) return
        const nextValue = (value as Option[]).filter(v => v.value !== o.value)

        updateStoredValue(nextValue)
        setChoosing(false)
        emitChange(nextValue)
    }

    const handleListWheel = (e: React.WheelEvent) => {
        const el = e.currentTarget
        const isAtTop = el.scrollTop === 0 && e.deltaY < 0
        const isAtBottom = el.scrollHeight - el.scrollTop === el.clientHeight && e.deltaY > 0

        if (!isAtTop && !isAtBottom) {
            e.stopPropagation()
        } else {
            e.stopPropagation()
        }
    }

    useImperativeHandle(ref, () => ({
        setSelected: (option: SelectValue) => {
            updateStoredValue(normalizeValue(option))
        },
        getValue: () => (value ?? null) as (Option | Option[] | SelectPrimitive | null)
    }), [value, options, supportsManualInput, multiple, tokenizer, inForm, name])

    useEffect(() => {
        if (inForm || selected === undefined) return
        setValue(normalizeValue(selected))
    }, [selected, inForm, options, supportsManualInput, multiple, tokenizer])

    useEffect(() => {
        if (!choosing) {
            if (_search.current) _search.current?.setValue("")
            setQuery(null)
            setActiveIndex(-1)
            setExpandedSubtrees(new Set())
            return
        }

        const handleOutsidePointerDown = (e: MouseEvent) => {
            const target = e.target as Node
            const clickedInsideTrigger = _container.current?.contains(target)
            const clickedInsidePop = _pop.current?.contains(target)
            if (!clickedInsideTrigger && !clickedInsidePop) {
                setChoosing(false)
            }
        }

        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault()
                setChoosing(false)
            }
        }

        document.addEventListener("mousedown", handleOutsidePointerDown, true)
        document.addEventListener("keydown", handleGlobalKeyDown)

        return () => {
            document.removeEventListener("mousedown", handleOutsidePointerDown, true)
            document.removeEventListener("keydown", handleGlobalKeyDown)
        }
    }, [choosing])

    useEffect(() => {
        const onSelectOpen = (e: Event) => {
            const detail = (e as CustomEvent<{ id?: string }>).detail
            if (!detail?.id) return
            if (detail.id === _id) return
            setChoosing(false)
        }

        document.addEventListener(SELECT_OPEN_EVENT, onSelectOpen as EventListener)
        return () => {
            document.removeEventListener(SELECT_OPEN_EVENT, onSelectOpen as EventListener)
        }
    }, [_id])

    useEffect(() => {
        if (!choosing) return
        document.dispatchEvent(new CustomEvent(SELECT_OPEN_EVENT, { detail: { id: _id } }))
    }, [choosing, _id])

    useEffect(() => {
        const syncOptionsMinWidth = () => {
            const displayEl = _container.current?.querySelector(".--select-display") as HTMLElement | null
            setOptionsMinWidth(displayEl?.offsetWidth)
        }

        syncOptionsMinWidth()

        if (!choosing) return

        window.addEventListener("resize", syncOptionsMinWidth)
        return () => {
            window.removeEventListener("resize", syncOptionsMinWidth)
        }
    }, [choosing, value, supportsManualInput, variant, themeVariant, className])

    const updateQuery = useDebounce((q: string) => setQuery(q === "" ? null : q), 300)
    const updateManualInput = useDebounce((val: string) => commitManualInputValue(val), 300)

    const handleEditableChange = (e: ChangeEvent<HTMLInputElement>) => {
        const nextVal = e.target.value
        setEditableText(nextVal)
        updateManualInput(nextVal)
    }

    const filterOptionTree = (items: Option[]): Option[] => {
        if (!query) return items;
        const q = query.toLowerCase();

        return items.reduce<Option[]>((acc, option) => {
            const labelMatch = option.label.toLowerCase().includes(q);
            const nextSubOptions = option.subOptions ? filterOptionTree(option.subOptions) : [];

            if (labelMatch || nextSubOptions.length > 0) {
                acc.push({
                    ...option,
                    subOptions: nextSubOptions.length > 0 ? nextSubOptions : option.subOptions,
                });
            }

            return acc;
        }, []);
    };

    const visibleOptions = useMemo(() => filterOptionTree(options || []), [options, query]);

    const flatVisibleOptions = useMemo(() => {
        const result: Option[] = []
        const walk = (items: Option[], path = "root") => {
            items.forEach((option, index) => {
                const nodeKey = `${path}.${index}.${String(option.value)}`
                result.push(option)
                const hasSubOptions = !!(option.subOptions && option.subOptions.length > 0)
                const isExpanded = forceExpandSubOptions === true || !!query || expandedSubtrees.has(nodeKey)
                if (hasSubOptions && isExpanded) {
                    walk(option.subOptions!, nodeKey)
                }
            })
        }
        walk(visibleOptions)
        return result
    }, [visibleOptions, forceExpandSubOptions, query, expandedSubtrees])

    const moveActiveIndex = (delta: number) => {
        if (!flatVisibleOptions.length) return
        setActiveIndex((prev) => {
            const len = flatVisibleOptions.length
            let next = prev
            for (let i = 0; i < len; i++) {
                next = next < 0 ? (delta > 0 ? 0 : len - 1) : (next + delta + len) % len
                if (!flatVisibleOptions[next]?.disabled) return next
            }
            return -1
        })
    }

    const handleEditableKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Escape") {
            e.preventDefault()
            setChoosing(false)
            return
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            if (!choosing) {
                setChoosing(true)
            } else {
                moveActiveIndex(e.key === "ArrowDown" ? 1 : -1)
            }
            return
        }
        if (e.key !== "Enter") return
        e.preventDefault()

        if (choosing && activeIndex >= 0 && flatVisibleOptions[activeIndex] && !flatVisibleOptions[activeIndex].disabled) {
            updateValue(flatVisibleOptions[activeIndex])
            return
        }

        if (supportsManualInput) {
            const nextRawValue = e.currentTarget.value.trim()
            if (!nextRawValue) {
                setChoosing(false)
                return
            }

            const matchedOption = findOption(nextRawValue as SelectPrimitive)
            const nextValue = matchedOption ?? nextRawValue

            updateStoredValue(nextValue)
            emitChange(nextValue)
            setChoosing(false)
        }
    }

    const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
        if (disabled) return
        if (e.key === "Escape") {
            if (choosing) {
                e.preventDefault()
                setChoosing(false)
            }
            return
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            if (!choosing) {
                setChoosing(true)
                setActiveIndex(0)
            } else {
                moveActiveIndex(e.key === "ArrowDown" ? 1 : -1)
            }
            return
        }
        if (e.key === "Enter" && choosing && activeIndex >= 0) {
            const target = flatVisibleOptions[activeIndex]
            if (target && !target.disabled) {
                e.preventDefault()
                updateValue(target)
            }
        }
    }

    let flatCursor = 0
    const renderOptionTree = (items: Option[], depth = 0, path = "root"): ReactElement[] => {
        return items.flatMap((option, index) => {
            const currentFlatIndex = flatCursor++
            const nodeKey = `${path}.${index}.${String(option.value)}`;
            const hasSubOptions = !!(option.subOptions && option.subOptions.length > 0);
            const isExpanded = forceExpandSubOptions === true || !!query || expandedSubtrees.has(nodeKey);
            const node = <OptionItem
                updateValue={updateValue}
                checkIcon={checkIcon}
                selected={isSelected(option)}
                active={activeIndex === currentFlatIndex}
                key={`option-${nodeKey}-${option.label.replace(/\s+/g, `-`)}`}
                depth={depth}
                hasSubOptions={hasSubOptions}
                expanded={isExpanded}
                forceExpanded={forceExpandSubOptions === true}
                renderOption={renderOption}
                onToggleExpand={() => {
                    setExpandedSubtrees((prev) => {
                        const next = new Set(prev);
                        if (next.has(nodeKey)) next.delete(nodeKey);
                        else next.add(nodeKey);
                        return next;
                    });
                }}
                o={option} />;

            if (!hasSubOptions) return [node];
            if (!isExpanded) return [node];
            return [node, ...renderOptionTree(option.subOptions!, depth + 1, nodeKey)];
        });
    };

    const renderSelectedIcon = (opt?: Option) => {
        if (!opt?.icon) return null
        return typeof opt.icon === "string"
            ? <Icon as={`--selected-icon`} name={opt.icon} color={opt.iconColor} />
            : <Box as={`--selected-icon flex aic jcc`}>{opt.icon}</Box>
    }

    const trigger = useMemo(() => <Box
        ref={_container}
        data-required={required ? "true" : undefined}
        with={withProp}
        className={[
            `--select ${expanded == true ? `--expanded` : ``}`,
            `--${variant || themeVariant || Variant.Medium}`,
            `${name ? `--${name}` : ``}`,
            `${error ? "--has-error" : ""}`,
            `${disabled ? "--disabled" : ""} rel`
        ].join(" ").trim()} name={_id}>

        {supportsManualInput ? <Box
            data-value={currentOption?.value ?? (editableText || "-1")}
            className={`--select-display --select-anchor --selected --editable --${kind} flex aic rel ${className}`.trim()}
            style={style}
            onClick={(e) => e.stopPropagation()}
            {...forwardedRest as any}>
            { renderSelectedIcon(currentOption) }
            <Flex aic as="--label-wrapper">
                <Input
                    role="combobox"
                    aria-expanded={choosing}
                    aria-haspopup="listbox"
                    aria-controls={choosing ? listboxId : undefined}
                    className="--select-input"
                    disabled={disabled}
                    onChange={handleEditableChange}
                    onClick={(e) => {
                        e.stopPropagation()
                        if ( !disabled ) setChoosing(true)
                    }}
                    onKeyDown={handleEditableKeyDown}
                    placeholder={editablePlaceholder || label || "Choose"}
                    type="text"
                    value={editableText}
                />
            </Flex>

            <Button
                type="button"
                aria-label={choosing ? "Close options" : "Open options"}
                className={`--select-toggle rel flex aic jcc`}
                disabled={disabled}
                kind="plain"
                onClick={(e) => {
                    e.stopPropagation()
                    if ( !disabled ) setChoosing(prev => !prev)
                }}
                tabIndex={-1}
                withLabel={false}>
                {choosing ?
                    typeof arrowUpIcon === "string" ? <Icon name={arrowUpIcon} as={`--search-action`} /> : arrowUpIcon :
                    typeof arrowDownIcon === "string" ? <Icon name={arrowDownIcon} as={`--search-action`} /> : arrowDownIcon}
            </Button>
        </Box> : <Button
            type="button"
            role="combobox"
            aria-expanded={choosing}
            aria-haspopup="listbox"
            aria-controls={choosing ? listboxId : undefined}
            disabled={disabled}
            kind={kind}
            variant={variant || themeVariant || Variant.Medium}
            data-value={
                (tokenizer || multiple) && Array.isArray(value) && value.length > 0
                    ? value.map(v => v.value).join(",")
                    : (currentOption?.value ?? `-1`)
            }
            className={`--select-display --selected --select-anchor --${kind} flex aic rel ${className}`.trim()}
            withLabel={false}
            style={{
                ...style,
                ...(currentOption?.borderColor ? { ["--select-current-border-custom" as any]: `1px ${currentOption?.borderColor} solid` } : {}),
                ...(currentOption?.labelColor ? { ["--select-current-color-custom" as any]: currentOption?.labelColor } : {}),
                ...(currentOption?.bgColor ? { 
                    ["--select-current-bg-custom" as any]: `rgb(from ${currentOption?.bgColor} r g b / var(--select-current-bg-custom-opacity, 0.1))`,
                    ["--select-current-hover-custom" as any]: `rgb(from ${currentOption?.bgColor} r g b / var(--select-current-bg-custom-opacity, 0.15))`,
                } : {})
            }}
            onKeyDown={handleTriggerKeyDown}
            onClick={(e) => {
                e.stopPropagation()
                if ( !disabled ) setChoosing(prev => !prev)
            }}
            {...forwardedRest as any}>
            { renderSelectedIcon(currentOption) }
            <Flex aic as="--label-wrapper">
                {tokenizer && Array.isArray(value) && value.length > 0 ? (
                    <Flex as={`--tokens-wrap${wrapTokens === true ? ` --wrap` : ``}`}>
                        {value.map(v => (
                            <Flex key={v.value} aic as="--token">
                                <Text as={`--token-label`}>{v.label}</Text>
                                <Box as={`--token-remove`} onClick={(e) => removeToken(e, v)}>
                                    {crossIcon}
                                </Box>
                            </Flex>
                        ))}
                        {value.length < options.length && <Text as="--label">
                            {label || "Choose"}
                        </Text>}
                    </Flex>
                ) : (
                    <Text 
                        as="--label"
                        style={currentOption?.labelColor ? { color: currentOption?.labelColor } : undefined}>
                        {Array.isArray(value)
                            ? (value.length > 0 ? `${value.length} selected` : label || "Choose")
                            : (currentOption?.label || label || "Choose")}
                    </Text>
                )}
            </Flex>

            <Box className={`--svg-arrow rel flex aic jcc`}>{choosing ?
                typeof arrowUpIcon === "string" ? <Icon name={arrowUpIcon} as={`--search-action`} /> : arrowUpIcon :
                typeof arrowDownIcon === "string" ? <Icon name={arrowDownIcon} as={`--search-action`} /> : arrowDownIcon}</Box>
        </Button>}

    </Box>, [required, withProp, expanded, variant, themeVariant, name, error, disabled, _id, listboxId,
        supportsManualInput, currentOption, editableText, className, style, forwardedRest,
        handleEditableChange, handleEditableKeyDown, handleTriggerKeyDown, editablePlaceholder, label, arrowDownIcon, arrowUpIcon,
        choosing, tokenizer, value, wrapTokens, options, crossIcon, removeToken])

    const { root, canUseDocument, floatingRef, floatingStyle, isPositioned } = useAnchor(trigger, '--select-anchor', {
        open: choosing,
        autoFlip: true,
        preferredPlacement: 'bottom',
        margin: 2,
    })

    useEffect(() => {
        if (choosing && isPositioned && withSearch) {
            _search.current?.focus()
        }
    }, [choosing, isPositioned, withSearch])

    const optionsList = <Box
        id={listboxId}
        role="listbox"
        aria-multiselectable={multiple || tokenizer ? true : undefined}
        className={`--select-options-list --options-list --${variant || themeVariant || Variant.Medium} --allow-scroll -fx flex cols fixed zIndex:var(--max-z-index)`}
        aria-hidden={!choosing}
        onWheel={handleListWheel}
        onKeyDown={handleTriggerKeyDown}
        style={{
            ...floatingStyle,
            visibility: choosing && isPositioned ? "visible" : "hidden",
            pointerEvents: choosing && isPositioned ? "auto" : "none",
            minWidth: optionsMinWidth ? `${optionsMinWidth}px` : "anchor-size(width)",
            maxHeight: maxHeight || `auto`
        }}
        ref={(node) => {
            _pop.current = node;
            floatingRef.current = node;
        }}
        fx={{
            from: { y: 5, opacity: 0 },
            to: { y: 0, opacity: 1 },
            when: choosing && isPositioned,
            duration: .05
        }}>
        { withSearch && <Box as={`--select-search --no-shrink flex --sticky`}><Search
            ref={_search}
            autoFocus
            variant={searchVariant || Variant.Small}
            placeholder={searchPlaceholder || `Search...`}
            onChange={updateQuery}
        /></Box>}
        { label && <OptionGroupHead label={label} /> }
        {renderOptionTree(visibleOptions)}
    </Box>

    return <>
        {root}
        {canUseDocument && choosing ? createPortal(optionsList, document.body) : null}
    </>
}) as SelectComponent

Select.displayName = `Zuz.Select`

export default Select