"use client";
import { PubSub } from "@zuzjs/core";
import { FC, forwardRef, JSX, Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useBase } from "../../hooks";
import { animationProps, BoxProps, dynamic, TRANSITION_CURVES, TRANSITIONS } from "../../types";
import Box from "../Box";
import Pagination from "../Pagination";
import { PaginationController, PaginationStyle } from "../Pagination/types";
import Spinner from "../Spinner";
import { SPINNER } from "../Spinner/types";
import Text from "../Text";
import TRow from "./row";
import type { Column, TableController, TableProps, TableSortCallback } from "./types";

/**
 * Table component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Table schema={[{ id: "name", value: "Name" }]} rows={[{ name: "Jane Doe" }]} rowsPerPage={10} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Table schema={[{ id: "id", value: "ID" }, { id: "name", value: "Name" }]} rows={[{ id: 1, name: "Jane" }]} sortable filterable rowsPerPage={20} />
 * ```
 * @param schema - schema prop
 * @param rows - Array of row data
 * @param rowsPerPage - rowsPerPage prop
 * @param sortable - sortable prop
 * @param filterable - filterable prop
 */
const Table = <T, >(props: TableProps<T>, ref: Ref<TableController>) => {

    const { 
        schema = [], 
        rows, 
        rowCount,
        rowsPerPage,
        currentPage,
        pagination,
        paginationHash,
        showPaginationOnZeroPageCount,
        animateRows,
        header,
        rowClassName,
        selectableRows,
        hoverable,
        sortBy,
        loading,
        loadingRowCount,
        loadingMessage,
        spinner,
        emptyMessage,
        selectedRows,
        onSort,
        onRowClick,
        onRowSelectToggle,
        onPageChange,
        onRowContextMenu,
        ...pops 
    } = props

    const safeRows = rows ?? [];
    const firstSchemaId = schema[0]?.id ?? 'empty';

    const _pagination = useRef<PaginationController>(null)
    const _schemaParsed = useMemo(() => schema.reduce((prev, c: Column<T>) => {
        prev[c.id] = {
            flex: c.weight || 1,
            ...(c.w && { width: c.w }),
            ...(c.maxW && { maxWidth: c.maxW }),
            ...(c.minW && { minWidth: c.minW }),
            ...(c.h && { height: c.h }),
            ...(c.maxH && { maxHeight: c.maxH }),
            ...(c.minH && { minHeight: c.minH }),
        }
        return prev
    }, {} as dynamic), [schema])
    const _cols = useMemo(() => Object.keys(_schemaParsed), [_schemaParsed])
    const _header = useMemo(() => header === undefined ? true : header, [header])
    const {
        style,
        className,
        rest
    } = useBase<"div">(pops)
    const _tableRef = useRef<HTMLDivElement>(null)
    const pubsub = useMemo(() => new PubSub(), [])
    const [_sortBy, setSortBy] = useState<string | null>(sortBy || null)
    const [_sortDir, setSortDir] = useState<number>(1)
    const [_loading, _setLoading] = useState<boolean>(Boolean(loading))
    const _loadingMessage = loadingMessage ?? `loading`
    const isEmpty = useMemo(() => !_loading && safeRows.length === 0, [_loading, safeRows.length])

    useEffect(() => {
        if (loading !== undefined) {
            _setLoading(loading)
        }
    }, [loading])

    useEffect(() => {
        if (sortBy !== undefined) {
            setSortBy(sortBy || null)
        }
    }, [sortBy])

    const renderEmpty = useCallback(() => {
        if ( emptyMessage ){
            if ( typeof emptyMessage === `function` ){
                const Empty = emptyMessage as FC
                return <Empty />
            }
            return emptyMessage
        }
        return <Text as={`tac s:18 mt:75`}>No Record Found</Text>
    }, [emptyMessage])

    const handleSort : TableSortCallback = useCallback((col, dir) => {
        setSortBy(col)
        setSortDir(dir)
        onSort?.(col, dir)
    }, [onSort])

    const totalItems = rowCount ?? safeRows.length
    const perPage = rowsPerPage || 10
    const possiblePage = totalItems / perPage

    const _paginated = useMemo(() => (showPaginationOnZeroPageCount || (possiblePage > 1)) ? <Pagination
        hash={paginationHash}
        ref={_pagination}
        renderOnZeroPageCount={showPaginationOnZeroPageCount}
        onPageChange={onPageChange}
        paginationStyle={PaginationStyle.Table}
        startPage={currentPage}
        itemCount={totalItems}
        itemsPerPage={perPage}
    /> : null, [showPaginationOnZeroPageCount, possiblePage, paginationHash, onPageChange, currentPage, totalItems, perPage])

    useImperativeHandle(ref, () => ({
        setLoading( mod: boolean ){
            _setLoading(mod)
        }
    }), [])

    return <Box
        role="table"
        {...(rest as BoxProps)}
        style={style}
        className={`--table ${(hoverable ?? true) ? `--hoverable` : ``} flex cols rel ${className}`.trim()}
        ref={_tableRef}>
        {_header === true && <TRow 
            sortBy={_sortBy}
            sortDir={_sortDir}
            onSort={handleSort} 
            tableRef={_tableRef} 
            pubsub={pubsub} 
            selectable={selectableRows} 
            index={-1} 
            schema={schema} 
            loading={false}
            styles={_schemaParsed}  /> }

        {_loading && <Box as={`center-x flex aic --table-spinner`}>
            <Spinner type={spinner || SPINNER.Simple} />
            {_loadingMessage && <Text as={`--table-loading-message`}>{_loadingMessage}</Text>}
        </Box>}

        {_loading && Array(loadingRowCount || 5).fill(null).map((_, index) => <TRow 
            key={`--trow-loading-${index}-${firstSchemaId}`} 
            tableRef={_tableRef}
            index={index}
            pubsub={pubsub}
            schema={schema as any}  
            styles={_schemaParsed}
            loading={true}
            animate={animateRows} 
            onRowClick={onRowClick}
            />)}    
        {!_loading && safeRows.map((row, index: number) => <TRow 
            key={`--trow-${(row as dynamic)?.id ?? index}-${firstSchemaId}`} 
            tableRef={_tableRef}
            pubsub={pubsub}
            loading={false}
            index={index} 
            schema={schema}  
            ids={_cols}
            styles={_schemaParsed}
            animate={animateRows} 
            data={row} 
            onRowClick={onRowClick}
            rowClassName={rowClassName}
            selectable={selectableRows}
            selected={selectedRows?.includes((row as dynamic)?.id)}
            onSelect={onRowSelectToggle}
            onContextMenu={onRowContextMenu} />)}
        {isEmpty && renderEmpty()}
        {pagination && _paginated && <Box 
            aria-hidden={!pagination || !_paginated}
            {...( animateRows ? { fx: {
                transition: TRANSITIONS.SlideInBottom,
                curve: TRANSITION_CURVES.EaseInOut,
                delay: .02 * (safeRows.length + 1),
                when: !_loading && Boolean(pagination) && _paginated != null
            } as animationProps} : {} )}
            as={`--row flex aic --row-footer`}>{_paginated}</Box>}
    </Box>

}

Table.displayName = `Zuz.Table`

/**
 * Table component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Table schema={[{ id: "name", value: "Name" }]} rows={[{ name: "Jane Doe" }]} rowsPerPage={10} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Table schema={[{ id: "id", value: "ID" }, { id: "name", value: "Name" }]} rows={[{ id: 1, name: "Jane" }]} sortable filterable rowsPerPage={20} />
 * ```
 */
const ForwardedTable = forwardRef(Table) as <T>(props: TableProps<T> & { ref?: Ref<TableController> }) => JSX.Element

export default ForwardedTable