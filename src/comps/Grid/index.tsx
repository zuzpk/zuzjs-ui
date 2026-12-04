"use client";

import { Children, CSSProperties, ReactNode, UIEventHandler, useEffect, useId, useMemo, useRef, useState } from "react";
import { useBase } from "../../hooks";
import { BoxProps } from "../../types";
import Box from "../Box";
import ScrollView from "../ScrollView";
import { GridBreakpoints, GridProps } from "./types";

const BREAKPOINT_ORDER = ["ph", "sm", "md", "lg", "xl"] as const;

const mediaQueries: Record<(typeof BREAKPOINT_ORDER)[number], string> = {
    ph: `(max-width: 599px)`,
    sm: `(min-width: 600px) and (max-width: 767px)`,
    md: `(min-width: 768px)`,
    lg: `(min-width: 992px)`,
    xl: `(min-width: 1200px)`,
};

const isBreakpointObject = (value: any): value is GridBreakpoints => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const resolveTrackTemplate = (value?: string | number) => {
    if (typeof value === "number") return `repeat(${value}, 1fr)`;
    return value;
};

const resolveJustify = (value?: GridProps["justify"]) => {
    if (value === "between") return "space-between";
    if (value === "around") return "space-around";
    return value;
};

function toNumeric(value: string | number | undefined, fallback: number): number;
function toNumeric(value: string | number | undefined, fallback?: undefined): number | undefined;
function toNumeric(value: string | number | undefined, fallback?: number): number | undefined {
    if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
    if (typeof value === "string") {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
}

const resolveExplicitColumnCount = (value?: string | number) => {
    if (typeof value === "number" && value > 0) {
        return value;
    }

    if (typeof value === "string") {
        const repeatMatch = value.match(/repeat\(\s*(\d+)\s*,/i);
        if (repeatMatch) {
            return Number.parseInt(repeatMatch[1], 10);
        }
    }

    return null;
};

const Grid = (props: GridProps) => {

    const {
        ref,
        cols,
        rows,
        columns,
        gap,
        gapX,
        gapY,
        columnGap,
        rowGap,
        align,
        alignItems,
        justify,
        justifyContent,
        inline,
        flow,
        autoFlow,
        autoCols,
        autoRows,
        autoColumns,
        autoRow,
        template,
        areas,
        scrollView,
        scrollViewProps,
        virtualize = false,
        virtualCount,
        virtualRowHeight,
        virtualViewportHeight,
        virtualOverscanRows = 2,
        virtualItemMinWidth,
        virtualRenderItem,
        ...pops
    } = props;

    const { className, style, rest } = useBase(pops);
    const rawId = useId();
    const stableGridId = useMemo(() => `grid-${rawId.replace(/:/g, "")}`, [rawId]);

    const resolvedCols = columns ?? cols;
    const resolvedRows = rows;
    const resolvedGapX = columnGap ?? gapX ?? gap;
    const resolvedGapY = rowGap ?? gapY ?? gap;
    const resolvedAlign = alignItems ?? align;
    const resolvedJustify = justifyContent ?? justify;
    const resolvedFlow = autoFlow ?? flow;
    const resolvedAutoCols = autoColumns ?? autoCols;
    const resolvedAutoRows = autoRow ?? autoRows;
    const resolvedTemplate = areas ?? template;

    const hasResponsiveCols = isBreakpointObject(resolvedCols);
    const hasResponsiveRows = isBreakpointObject(resolvedRows);

    const viewportRef = useRef<HTMLDivElement>(null);
    const [virtualWidth, setVirtualWidth] = useState(0);
    const [browserViewportWidth, setBrowserViewportWidth] = useState(0);
    const [measuredViewportHeight, setMeasuredViewportHeight] = useState(0);
    const [scrollTop, setScrollTop] = useState(0);

    const gridStyles: CSSProperties = {
        ...( inline ? { display: "inline-grid" } : {} ),
        ...(!hasResponsiveCols ? { gridTemplateColumns: resolveTrackTemplate(resolvedCols) } : {}),
        ...(!hasResponsiveRows ? { gridTemplateRows: resolveTrackTemplate(resolvedRows) } : {}),
        columnGap: resolvedGapX,
        rowGap: resolvedGapY,
        alignItems: resolvedAlign,
        justifyContent: resolveJustify(resolvedJustify),
        gridAutoFlow: resolvedFlow,
        gridAutoColumns: resolvedAutoCols,
        gridAutoRows: resolvedAutoRows,
        gridTemplateAreas: resolvedTemplate,
        ...style,
    };

    useEffect(() => {
        if (!virtualize || typeof window === "undefined") return;

        const updateWidth = () => {
            const winWidth = window.innerWidth;
            setBrowserViewportWidth(winWidth);
            const nextWidth = viewportRef.current?.clientWidth ?? winWidth;
            setVirtualWidth(nextWidth);
            const nextHeight = viewportRef.current?.clientHeight ?? 0;
            setMeasuredViewportHeight(nextHeight);
        };

        updateWidth();

        const observer = typeof ResizeObserver !== "undefined"
            ? new ResizeObserver(updateWidth)
            : null;

        if (observer && viewportRef.current) {
            observer.observe(viewportRef.current);
        }

        window.addEventListener("resize", updateWidth);

        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", updateWidth);
        };
    }, [virtualize]);

    // Generate responsive CSS in deterministic breakpoint order
    const responsiveStyleSheet = useMemo(() => {
        let css = "";
        if (hasResponsiveCols) {
            const colsObj = resolvedCols as GridBreakpoints;
            for (const bp of BREAKPOINT_ORDER) {
                const val = colsObj[bp];
                if (val === undefined) continue;
                const templateStr = resolveTrackTemplate(val);
                css += `@media ${mediaQueries[bp]} { [data-grid-id="${stableGridId}"][data-grid-cols] { grid-template-columns: ${templateStr}; } } `;
            }
        }
        if (hasResponsiveRows) {
            const rowsObj = resolvedRows as GridBreakpoints;
            for (const bp of BREAKPOINT_ORDER) {
                const val = rowsObj[bp];
                if (val === undefined) continue;
                const templateStr = resolveTrackTemplate(val);
                css += `@media ${mediaQueries[bp]} { [data-grid-id="${stableGridId}"][data-grid-rows] { grid-template-rows: ${templateStr}; } } `;
            }
        }
        return css.trim();
    }, [hasResponsiveCols, hasResponsiveRows, resolvedCols, resolvedRows, stableGridId]);

    // Build data attributes for responsive cols/rows
    const dataAttrs = useMemo(() => {
        const attrs: Record<string, string> = {};
        if (hasResponsiveCols || hasResponsiveRows) {
            attrs['data-grid-id'] = stableGridId;
            if (hasResponsiveCols) {
                attrs['data-grid-cols'] = 'responsive';
            }
            if (hasResponsiveRows) {
                attrs['data-grid-rows'] = 'responsive';
            }
        }
        return attrs;
    }, [hasResponsiveCols, hasResponsiveRows, stableGridId]);

    // Inject & clean up responsive styles inside useEffect (SSR-safe)
    useEffect(() => {
        if (!responsiveStyleSheet || typeof document === "undefined") return;
        const styleEl = document.createElement("style");
        styleEl.setAttribute("data-grid-style", stableGridId);
        styleEl.textContent = responsiveStyleSheet;
        document.head.appendChild(styleEl);

        return () => {
            styleEl.remove();
        };
    }, [responsiveStyleSheet, stableGridId]);

    if (virtualize) {
        const childArray = Children.toArray(rest.children);
        const count = typeof virtualCount === "number"
            ? virtualCount
            : childArray.length;

        const effectiveGapX = toNumeric(resolvedGapX as string | number | undefined, 10);
        const explicitCols = !hasResponsiveCols
            ? resolveExplicitColumnCount(resolvedCols)
            : null;
        const resolvedItemMinWidth = virtualItemMinWidth
            ?? (explicitCols && virtualWidth > 0
                ? Math.max(1, (virtualWidth - Math.max(0, explicitCols - 1) * effectiveGapX) / explicitCols)
                : 110);
        const widthForCalc = Math.max(virtualWidth || browserViewportWidth || resolvedItemMinWidth, resolvedItemMinWidth);
        const dynamicCols = explicitCols
            ? explicitCols
            : Math.max(1, Math.floor((widthForCalc + effectiveGapX) / (resolvedItemMinWidth + effectiveGapX)));
        const viewportHeightFromProps = toNumeric(scrollViewProps?.style?.height as string | number | undefined, undefined);
        const effectiveViewportHeight = virtualViewportHeight
            ?? viewportHeightFromProps
            ?? (measuredViewportHeight > 0 ? measuredViewportHeight : 620);
        const effectiveRowHeight = Math.max(1, virtualRowHeight ?? resolvedItemMinWidth);

        const totalRows = Math.ceil(count / dynamicCols);
        const startRow = Math.max(0, Math.floor(scrollTop / effectiveRowHeight) - virtualOverscanRows);
        const endRow = Math.min(totalRows, Math.ceil((scrollTop + effectiveViewportHeight) / effectiveRowHeight) + virtualOverscanRows);

        const startIndex = startRow * dynamicCols;
        const endIndex = Math.min(count, endRow * dynamicCols);
        const topSpacerHeight = startRow * effectiveRowHeight;
        const bottomSpacerHeight = Math.max(0, (totalRows - endRow) * effectiveRowHeight);

        const visibleChildren: ReactNode[] = [];
        for (let index = startIndex; index < endIndex; index += 1) {
            if (virtualRenderItem) {
                visibleChildren.push(virtualRenderItem(index));
            } else if (index < childArray.length) {
                visibleChildren.push(childArray[index]);
            }
        }

        const virtualGridStyles: CSSProperties = {
            ...gridStyles,
            gridTemplateColumns: `repeat(${dynamicCols}, 1fr)`,
        };

        const gridNode = <>
            <Box style={{ height: topSpacerHeight }} />
            <Box
                className={["--grid", className].filter(Boolean).join(" ")}
                style={virtualGridStyles}
                {...(dataAttrs as any)}>
                {visibleChildren}
            </Box>
            <Box style={{ height: bottomSpacerHeight }} />
        </>;

        if (scrollView) {
            return <ScrollView
                ref={ref as any}
                {...scrollViewProps}
                onScroll={(event) => {
                    setScrollTop(event.currentTarget.scrollTop);
                    scrollViewProps?.onScroll?.(event);
                }}
                style={{
                    height: effectiveViewportHeight,
                    ...(scrollViewProps?.style || {}),
                }}>
                <Box ref={viewportRef}>
                    {gridNode}
                </Box>
            </ScrollView>
        }

        const { onScroll: restOnScroll, children: _ignoredChildren, ...boxRest } = rest as typeof rest & {
            onScroll?: UIEventHandler<HTMLDivElement>;
        };

        return <Box
            {...(boxRest as BoxProps)}
            ref={ref}
            className={[className].filter(Boolean).join(" ")}
            style={{
                height: effectiveViewportHeight,
                overflowY: "auto",
                overflowX: "hidden",
            }}
            onScroll={(event) => {
                setScrollTop(event.currentTarget.scrollTop);
                restOnScroll?.(event);
            }}>
            <Box ref={viewportRef}>
                {gridNode}
            </Box>
        </Box>
    }

    const gridElement = <Box
        ref={scrollView ? undefined : ref}
        className={["--grid", className].filter(Boolean).join(" ")}
        style={gridStyles}
        {...(dataAttrs as any)}
        {...rest as BoxProps}
    />;

    if (scrollView) {
        return <ScrollView ref={ref as any} {...scrollViewProps}>
            {gridElement}
        </ScrollView>;
    }

    return gridElement;


}

Grid.displayName = "Zuz.Grid";

export default Grid