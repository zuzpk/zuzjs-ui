"use client";
import { PubSub } from "@zuzjs/core";
import { CSSProperties, MouseEvent, ReactNode } from "react";
import Box from "../Box";
import SVGIcons from "../svgicons";
import type { Column } from "./types";

const TColumn = <T, >(props: Column<T> & { 
    idx: number,
    style?: CSSProperties,
    pubsub: PubSub,
    sortBy?: string | null,
    sortDir?: number,
    onClick?: (e: MouseEvent<HTMLDivElement>) => void,
}) => {

    const { idx, id, as, weight, style, value, render, resize, sortBy, sortDir, sortable, onSort, onClick } = props;

    const isSorted = sortBy !== null && sortBy !== undefined && String(sortBy) === String(id);
    const currentDir = isSorted ? (sortDir ?? 1) : 0;

    const _onSort = (e: MouseEvent<HTMLDivElement>) => {
        onClick?.(e);
        if (sortable) {
            const nextDir = currentDir === 1 ? -1 : 1;
            onSort?.(String(id), nextDir);
        }
    };

    return <Box 
        role={idx === -1 ? "columnheader" : "cell"}
        aria-sort={idx === -1 && sortable ? (isSorted ? (currentDir === 1 ? "ascending" : "descending") : "none") : undefined}
        style={{
            flex: weight || 1,
            ...style
        }}
        as={`--col flex aic ${as || ``} ${sortable ? `--sortable` : ``}`}
        onClick={_onSort}>
        <Box as={`--colv`}>
            {value as ReactNode}
        </Box>
        { idx === -1 
            && sortable
            && isSorted
            && <Box as={`--arrow flex aib`}>{currentDir === 1 ? SVGIcons.arrowUp : SVGIcons.arrowDown}</Box> }
    </Box>

}

TColumn.displayName = `Zuz.Column`

export default TColumn