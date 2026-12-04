"use client";
import { useResizeObserver } from "@zuzjs/hooks";
import { Ref, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useBase } from "../../hooks";
import { BoxProps } from "../../types";
import Box from "../Box";
import Segmented from "../Segmented";
import { Segment } from "../Segmented/types";
import TabBody from "./body";
import { TabViewHandler, TabViewProps } from "./types";


// const TabView = forwardRef<TabViewHandler, TabViewProps>((props, ref) => {
/**
 * TabView component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <TabView tabs={[{ label: "Tab 1", content: "Content 1" }]} onChange={(active) => console.log(active)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <TabView tabs={[{ label: "Tab 1", content: "Content 1" }, { label: "Tab 2", content: "Content 2" }]} defaultActive={0} />
 * ```
 * @param tabs - tabs prop
 * @param onChange - Callback function triggered when value changes
 * @param defaultActive - defaultActive prop
 */
const TabView = ({
    ref,
    ...props
} : TabViewProps & {
    ref? : Ref<TabViewHandler>
}) => {
    
    const { 
        tabs: _tabs, 
        speed = 0.3, 
        prerender = true,
        variant,
        tabStyle = `fixed`, 
        onChange,
        transitionType = "slide",
        height,
        defaultActive = 0,
        ...rest 
    } = props;

    const speedInSeconds = speed > 10 ? speed / 1000 : speed;

    const [activeTab, setActiveTab] = useState(() => {
        if (!_tabs.length) return 0
        return Math.min(Math.max(defaultActive, 0), _tabs.length - 1)
    });
    const [tabHeights, setTabHeights] = useState<Record<number, number>>({});
    const tabview = useRef<HTMLDivElement>(null)
    const size = useResizeObserver(tabview)
    const tabViewID = useId()
    const hasMeasured = useMemo(() => size.width > 0, [size.width]);

    const tabs = useMemo(() => _tabs.map((t, index) => ({
        ...t,
        key: t.key ?? t.tag ?? String(index),
    })), [_tabs])

    useEffect(() => {
        if (!tabs.length) {
            setActiveTab(0);
        } else {
            setActiveTab((prev) => Math.min(Math.max(prev, 0), tabs.length - 1));
        }
    }, [tabs.length]);

    const safeActiveTab = tabs.length ? Math.min(Math.max(activeTab, 0), tabs.length - 1) : 0;

    useImperativeHandle(ref, () => ({
        setTab: (index: number) => {
            if (!tabs.length) {
                setActiveTab(0);
                return;
            }
            const clamped = Math.min(Math.max(Math.floor(index), 0), tabs.length - 1);
            setActiveTab(clamped);
        }
    }), [tabs.length])

    const { 
        style, 
        className, 
        rest: baseRest 
    } = useBase<"div">({
        as: `flex cols w-full no-overflow ${rest.as || ""}`,
        ...rest
    });

    const setTabHeight = useCallback((index: number, measuredHeight: number) => {
        setTabHeights((current) => current[index] === measuredHeight ? current : { ...current, [index]: measuredHeight });
    }, []);
    const measuredHeights = Object.values(tabHeights);
    const tabBodyHeight = height === "fit-content"
        ? tabHeights[safeActiveTab]
        : height === "max-content"
            ? (measuredHeights.length > 0 ? Math.max(...measuredHeights) : undefined)
            : undefined;

    const getTrackStyle = () => {

        switch (transitionType) {
            case "fade":
            case "scale":
                return { display: 'grid', gridTemplateColumns: '1fr', width: `100%` };
            default: // slide
                return { 
                    width: `${tabs.length * 100}%`,
                    alignItems: 'flex-start',
                    display: 'flex', 
                    transform: `translate3d(-${safeActiveTab * size.width}px, 0, 0)`,
                    transition: hasMeasured ? `transform ${speedInSeconds}s cubic-bezier(0.4, 0, 0.2, 1)` : 'none'
                };
        }
    };

    return <Box
        {...(baseRest as BoxProps)}
        ref={tabview}
        style={style}
        className={`--tabview --${tabStyle} flex cols ${className}`}>
        
        <Segmented
            as={`--tabview-head`}
            variant={variant}
            onSwitch={(segment: Segment) => {
                const index = segment.index ?? tabs.findIndex((t) => t.tag === segment.tag)
                if (index < 0 || index >= tabs.length) return
                setActiveTab(index)
                const tab = tabs[index]
                if (!tab) return
                tab.onSelect?.(tab, index)
                onChange?.(tab, index)
            }}
            selected={safeActiveTab}
            items={tabs.reduce((arr, c, index) => {
                arr.push({
                    icon: c.icon,
                    index,
                    label: c.label,
                    tag: c.tag
                })
                return arr
            }, [] as Segment[])}
        />

        <Box 
            className={`--tabview-body`} 
            style={{
                display: 'grid',
                gridTemplateRows: tabBodyHeight === undefined ? '1fr' : 'auto',
                height: tabBodyHeight === undefined ? undefined : `${tabBodyHeight}px`,
                transition: hasMeasured
                    ? `height ${speedInSeconds}s cubic-bezier(0.4, 0, 0.2, 1), grid-template-rows ${speedInSeconds}s cubic-bezier(0.4, 0, 0.2, 1)`
                    : 'none',
                overflow: 'hidden',
            }}>
            <Box style={{ overflow: 'hidden', position: 'relative' }}>
            <Box 
                className={`--track`}
                style={{
                    ...getTrackStyle(),
                }}>
                {tabs.map((tab, index) => <TabBody 
                        key={`tab-body-${tab.key}-${tabViewID}`}
                        isActive={index === safeActiveTab}
                        transitionType={transitionType}
                        speed={speedInSeconds}
                        width={size.width}
                        render={prerender || Boolean(tab.render) || index === safeActiveTab}
                        index={index}
                        onHeightChange={setTabHeight}
                        content={tab.body}
                    />)}
            </Box>
            </Box>
        </Box>

    </Box>

}

TabView.displayName = `Zuz.TabView`

export default TabView