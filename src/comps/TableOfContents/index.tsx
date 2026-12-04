"use client";
import { useId, useState } from "react";
import Box from "../Box";
import List from "../List";
import { TableOfContentsProps } from "./types";
import Text from "../Text";

/**
 * TableOfContents component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <TableOfContents items={[{ id: "intro", label: "Introduction" }, { id: "guide", label: "Guide" }]} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <TableOfContents items={[{ id: "intro", label: "Intro" }, { id: "api", label: "API" }]} onSelect={(id) => console.log(id)} />
 * ```
 * @param items - Array of items
 * @param onSelect - Callback function triggered on selection
 */
const TableOfContents = ({
    ref,
    ...props
} : TableOfContentsProps ) => {

    const { title, items = [], as, className, style, ...rest } = props;

    const [activeIndex, setActiveIndex] = useState(0);
    const tocId = useId();

    const handleClick = (e: React.MouseEvent, index: number, tag: string) => {
        e.preventDefault(); // Stop URL from changing to #tag
        setActiveIndex(index);
        
        // Optional: Smooth scroll to the section manually
        if (typeof document !== "undefined") {
            const element = document.getElementById(tag);
            element?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const hasItems = items.length > 0;

    return <Box 
        ref={ref}
        role="navigation"
        aria-label={typeof title === "string" ? title : "Table of contents"}
        data-toc-id={tocId}
        {...rest}
        style={style}
        className={className}
        as={`--table-of-contents rel flex cols ${!hasItems ? "--toc-empty" : ""} ${as || ""}`.trim()}>
        
        {title && <Text as={`--toc-title`}>{title}</Text>}
        
        {hasItems && <List 
            items={items.map((item, index) => <a 
                key={item.tag || index}
                aria-current={activeIndex === index ? "location" : undefined}
                className={activeIndex === index ? `--toc-active` : ``}
                style={{
                    anchorName: activeIndex === index ? '--toc-active' : 'none',
                    color: activeIndex === index ? `var(--table-of-contents-color-active)` : `var(--table-of-contents-color)`
                } as any}
                onClick={(e) => handleClick(e, index, item.tag)}
                href={`#${item.tag}`}>{item.label}</a>)} />}
    </Box>

}

TableOfContents.displayName = `Zuz.TableOfContents`;

export default TableOfContents