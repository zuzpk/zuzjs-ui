"use client";
import React, { forwardRef, useMemo } from "react";
import { useBase } from "../../hooks";
import Box from "../Box";
import Button from "../Button";
import Icon from "../Icon";
import List from "../List";
import { ListHandler } from "../List/types";
import SVGIcons from "../svgicons";
import Text from "../Text";
import { CrumbItem, CrumbProps } from "./types";

/**
 * Crumb component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Crumb items={[{ label: "Home" }, { label: "Products" }]} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Crumb items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: "Shoes" }]} separator="/" />
 * ```
 * @param items - Array of items
 * @param separator - separator prop
 */
const Crumb = forwardRef<HTMLUListElement | HTMLOListElement, CrumbProps>((props, ref) => {

    const { 
        items : _crumbItems, 
        variant, 
        separator = `arrow`, 
        textSize,
        maxItems,
        basePath,
        ...pops
    } = props

    const { className, style, rest } = useBase(pops)
    
    const crumbItems = useMemo(() => {
        const isString = `string` == typeof _crumbItems
        const _items : CrumbItem[] = isString ? [] : (_crumbItems || [])

        if ( isString ){
            _crumbItems.split(`,`).forEach((c) => {
                _items.push({
                    label: c
                })
            })
        }

        return _items
    }, [_crumbItems])

    const canSlice = useMemo(
        () => Boolean(maxItems && maxItems >= 2 && crumbItems.length > maxItems),
        [crumbItems.length, maxItems]
    )

    const items = canSlice ? [ 
        crumbItems[0],
        { ID: `.`, label: `...`, icon: `ellipsis`, action: () => {} },
        ...crumbItems.slice(-(maxItems! - 1))
    ] : crumbItems

    return <nav aria-label="Breadcrumb">
        <List 
            ref={(handle: ListHandler | null) => {
                if (typeof ref === 'function') {
                    ref(handle?.element ?? null);
                } else if (ref) {
                    (ref as React.MutableRefObject<HTMLUListElement | HTMLOListElement | null>).current = handle?.element ?? null;
                }
            }}
            className={`--crumb flex aic ${className}`.trim()}
            direction={`rows`}
            seperator={<Box as={`--crumb-chevron --spr-${typeof separator === "string" ? separator : "custom"}`}>{
                separator == `arrow` ? SVGIcons.chevronRightOutline
                    : separator == `slash` ? `/`
                    : separator == `dot` ? `•`
                    : separator
            }</Box>}
            style={{
                ...style,
                ...(textSize ? { "--text-size-custom": textSize } as React.CSSProperties : {})
            }}
            {...(rest as any)}
            items={items.map((item, index, _items) => {
                if (item.ID == `.`) {
                    return <Box key={`--crumb-ellipsis-${index}`} as={`flex aic gap:3`} aria-hidden="true">
                        {Array(3).fill(null).map((_, dotIdx) => <Box key={`--crumb-placeholder-${index}-${dotIdx}`} as={`w:4 h:4 bg:$text r:10`} />)}
                    </Box>
                }
                const isLast = !_items[index + 1];
                return <Button 
                    type="button"
                    variant={variant}
                    aria-current={isLast ? "page" : undefined}
                    onClick={() => item.action?.()}
                    key={`${item.label.replace(/\s+/g, `-`).toLowerCase()}-${index}`}
                    className={`--crumb-item`}
                    disabled={isLast}>
                    {item.icon && (typeof item.icon === "string"
                        ? <Icon as={`--crumb-icon`} name={item.icon} />
                        : <Box as={`--crumb-icon flex aic`}>{item.icon}</Box>)}
                    <Text as={`--crumb-label`}>{item.label}</Text>
                </Button>
            })}
        />
    </nav>

})

Crumb.displayName = `Zuz.Crumb`

export default Crumb