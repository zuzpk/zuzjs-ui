"use client";
import { forwardRef, useCallback, useEffect, useId, useRef, useState } from "react";
import useBase from "../../hooks/useBase";
import Box from "../Box";
import { CHART, ChartProps } from "./types";
import { useLineChart, UseLineChartDimensions, useResizeObserver } from "@zuzjs/hooks";
import { BoxProps } from "../../types";

/**
 * Chart component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Chart type="line" data={[{ x: "Jan", y: 10 }, { x: "Feb", y: 20 }]} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Chart type="bar" data={[{ x: "Q1", y: 100 }, { x: "Q2", y: 150 }]} xKey="x" yKey="y" title="Quarterly Revenue" />
 * ```
 * @param type - Component or input type
 * @param data - Data for visualization
 * @param xKey - xKey prop
 * @param yKey - yKey prop
 * @param title - Title text or element
 */
const Chart = forwardRef<HTMLDivElement, ChartProps>((props, ref) => {

    const { 
        data, 
        width, 
        height, 
        lineColor, 
        strokeWidth = 2, 
        gradientStartColor, 
        gradientEndColor,
        animated,
        animDuration = 2,
        animDelay = 0,
        padding = 0,
        type,
        ...pops 
    } = props;
    
    const {
        className,
        style,
        rest
    } = useBase(pops)

    const innerRef = useRef<HTMLDivElement>(null)
    const setComposedRef = useCallback((node: HTMLDivElement | null) => {
        innerRef.current = node
        if (typeof ref === "function") ref(node)
        else if (ref && typeof ref === "object") (ref as { current: HTMLDivElement | null }).current = node
    }, [ref])
    
    // State to store the actual dimensions of the container
    const observedDimensions = useResizeObserver(innerRef);
    
    const chartWidth = typeof width === 'number' ? width : observedDimensions.width;
    const chartHeight = typeof height === 'number' ? height : observedDimensions.height;

    const dimensionsForChartHook: UseLineChartDimensions = {
        width: chartWidth,
        height: chartHeight
    };
    
    // Generate a unique ID for the gradient to avoid conflicts if multiple charts are on the page
    const gradientId = useId();

    // Use the custom hook to get the SVG path data and area path data
    const { pathD, areaPathD } = useLineChart(data, dimensionsForChartHook, (padding + (strokeWidth || 2)) );

    // Ref for the line path element to get its total length for animation
    const linePathRef = useRef<SVGPathElement>(null);

    // State to store the calculated length of the line path
    const [linePathLength, setLinePathLength] = useState<number>(0);

    useEffect(() => {
        if (animated && linePathRef.current) {
            setLinePathLength(linePathRef.current.getTotalLength());
        }
    }, [animated, pathD, chartWidth, chartHeight]);

    return <Box 
        ref={setComposedRef}
        as={`--chart --${type || CHART.Line}-chart ${className}`.trim()}
        style={{
            ...style,
            width,
            height
        }}
        {...rest as BoxProps}>
            {/* Render SVG only if valid dimensions are available */}
            {chartWidth > 0 && chartHeight > 0 && <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            preserveAspectRatio="xMidYMid meet" // Ensures the SVG scales nicely
        >

            <defs>
                {/* Define the linear gradient for the fill */}
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={gradientStartColor} />
                    <stop offset="100%" stopColor={gradientEndColor} />
                </linearGradient>
            </defs>

            {/* Path for the gradient-filled area */}
            <path
                d={areaPathD}
                fill={`url(#${gradientId})`} // Apply the gradient fill
                stroke="none" // No stroke for the area
                style={animated ? { opacity: 0 } : undefined}>
                {/* SVG animate tag for fading in the area fill */}
                {animated && linePathLength > 0 && (
                    <animate
                        key={`area-anim-${linePathLength}`}
                        attributeName="opacity"
                        from="0"
                        to="1"
                        dur={`${animDuration || 2}s`}
                        begin={`${animDelay || 0}s`}
                        fill="freeze"
                    />
                )}
            </path>

            {/* Path for the line itself */}
            <path
                ref={linePathRef} // Assign ref to get path length
                d={pathD}
                fill="none" // No fill for the line
                stroke={lineColor} // Line color
                strokeWidth={strokeWidth} // Line thickness
                strokeLinecap="round" // Rounded line caps
                strokeLinejoin="round" // Rounded line joins
                // Apply animation properties if 'animated' is true
                style={animated ? (linePathLength > 0 ? {
                    strokeDasharray: linePathLength,
                    strokeDashoffset: linePathLength,
                } : { opacity: 0 }) : undefined} >
                {/* SVG animate tag for drawing the line path */}
                {animated && linePathLength > 0 && (
                    <animate
                        key={`line-anim-${linePathLength}`}
                        attributeName="stroke-dashoffset"
                        from={linePathLength}
                        to="0"
                        dur={`${animDuration || 2}s`}
                        begin={`${animDelay || 0}s`}
                        fill="freeze" // Keep the final state
                    />
                )}
            </path>

        </svg>}
    </Box>

})

Chart.displayName = `Zuz.Chart`

export default Chart