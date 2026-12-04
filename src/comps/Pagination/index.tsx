"use client";
import { toHash } from "@zuzjs/core";
import { Ref, useCallback, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useBase } from "../../hooks";
import Box from "../Box";
import Button from "../Button";
import ProgressBar from "../ProgressBar";
import { ProgressHandler } from "../ProgressBar/types";
import SVGIcons from "../svgicons";
import { PaginationController, PaginationPage, PaginationPageItem, PaginationProps, PaginationStyle } from "./types";

/**
 * Pagination component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Pagination total={100} pageSize={10} onChange={(page) => console.log(page)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Pagination total={250} pageSize={50} defaultPage={1} onChange={(page) => console.log(page)} />
 * ```
 * @param total - total prop
 * @param pageSize - pageSize prop
 * @param onChange - Callback function triggered when value changes
 * @param defaultPage - defaultPage prop
 */
const Pagination = ({
    ref,
    ...props
} : PaginationProps & {
    ref?: Ref<PaginationController>
}) => {

    const { 
        itemCount, 
        itemsPerPage,
        startPage,
        pageRange,
        paginationStyle,
        breakLabel,
        prevLabel,
        nextLabel,
        hash,
        loading,
        separator,
        seperator,
        renderOnZeroPageCount,
        asDots,
        progressBar,
        onPageChange,
        ...pops } = props

    const innerRef = useRef<HTMLDivElement>(null)
    const reactId = useId()
    const _separator = separator ?? seperator ?? ``
    const _hashKey = useMemo(() => {
        let acc = 0;
        for (let i = 0; i < reactId.length; i++) {
            acc = (acc * 31 + reactId.charCodeAt(i)) >>> 0;
        }
        return toHash(acc || 1);
    }, [reactId])
    const _hash = useCallback((input: number) => `${toHash(input, hash || 6, _hashKey)}${_separator}${_hashKey}`, [_hashKey, hash, _separator])
    const _breakLabel = useMemo(() => breakLabel || `...`, [breakLabel])
    const progressController = useRef<ProgressHandler>(null)
    
    const [ _currentPage, setCurrentPage ] = useState<PaginationPage>(() => ({ 
        id: hash ? 
            startPage ? `number` == typeof startPage ? _hash(startPage) : startPage
            : 1 : startPage || 1, 
        label: startPage || 1 
    }))
    
    useImperativeHandle(ref, () => ({
        setPage: (p) => setCurrentPage(p),
        getPage: () => _currentPage,
        setProgress: (p) => progressController.current?.setProgress?.(p),
        getProgress: () => progressController.current?.getProgress?.() ?? 0,
    }), [_currentPage])

    const {
        style,
        className,
        rest
    } = useBase(pops)

    const getPageValue = useCallback((p: PaginationPage) : number => {
        return (`number` === typeof p ? p : +(p as PaginationPageItem).label)
    }, [])

    const safeItemCount = Number.isFinite(itemCount) && itemCount > 0 ? itemCount : 0
    const safeItemsPerPage = Number.isFinite(itemsPerPage) && itemsPerPage > 0 ? itemsPerPage : 0
    
    const totalPages = useMemo(() => {
        if (safeItemCount <= 0 || safeItemsPerPage <= 0) return 0
        return Math.ceil(safeItemCount / safeItemsPerPage)
    }, [safeItemCount, safeItemsPerPage])

    const pages : PaginationPage[] = useMemo(() => {
        if (totalPages <= 0) return []

        const _pages : PaginationPage[] = []
        const currentVal = Math.min(Math.max(getPageValue(_currentPage), 1), totalPages)
        const range = Math.max(0, pageRange ?? 2)
        const prevs = Math.max(currentVal - range, 1)
        const nexts = Math.min(currentVal + range, totalPages)

        if (prevs > 1) _pages.push({ id: hash ? _hash(1) : 1, label : 1 });
        if (prevs > 2) _pages.push({ id: -1, label: _breakLabel });
        for (let i = prevs; i <= nexts; i++) _pages.push({ id: hash ? _hash(i) : i, label : i });
        if (nexts < totalPages - 1) _pages.push({ id: -1, label: _breakLabel });
        if (nexts < totalPages) _pages.push({ id: hash ? _hash(totalPages) : totalPages, label : totalPages });

        return _pages

    }, [_currentPage, totalPages, pageRange, hash, _hash, _breakLabel, getPageValue])

    const handlePage = useCallback((_newPage: PaginationPage) => {
        const newPage = _newPage as PaginationPageItem
        if ( totalPages <= 0 || +newPage.label < 1 || +newPage.label > totalPages ) return;
        setCurrentPage(newPage)
        onPageChange?.(newPage);
    }, [totalPages, onPageChange])

    if ( (totalPages <= 0 || pages.length <= 1) && ( renderOnZeroPageCount !== true ) ) return null

    const currentVal = getPageValue(_currentPage)
    const rangeStart = safeItemCount > 0 && safeItemsPerPage > 0 ? (currentVal - 1) * safeItemsPerPage + 1 : 0
    const rangeEnd = safeItemCount > 0 && safeItemsPerPage > 0 ? Math.min(currentVal * safeItemsPerPage, safeItemCount) : 0
    
    return <Box
        role="navigation"
        aria-label="Pagination"
        {...rest as any}
        ref={innerRef}
        style={style}
        as={`--pagination ${asDots === true ? `--as-dots` : ``} --pgt-${paginationStyle || PaginationStyle.Table} flex aic w:100% jcc ${className}`.trim()}>
        <Box as={`flex flex:1 aic --pgt-btns`}>
            {(pages.length > 0 ? pages : [{ id: 1, label: 1 }] as PaginationPage[]).map((page, index) => {
                const pageItem = page as PaginationPageItem
                const pageLabel = `string` == typeof page ? page : pageItem.label
                const isBreak = pageItem.id == -1
                const isCurrent = !isBreak && pageLabel == currentVal
                const hasProgress = asDots === true && progressBar === true && isCurrent
                return <Button 
                type="button"
                key={`--pg-${index}-${pageItem.id}`}
                disabled={isBreak || isCurrent}
                aria-current={isCurrent ? "page" : undefined}
                aria-label={isBreak ? "More pages" : `Page ${pageLabel}`}
                className={`${isCurrent ? `--current-page` : ``} ${hasProgress ? `--with-progress` : ``}`.trim()}
                onClick={() => handlePage(page)}>{
                    asDots === true ? hasProgress ? <ProgressBar ref={progressController} /> : ``
                    : pageLabel}</Button>
            })}
        </Box>
        <Box as={`flex aic jcc flex:1 --pagination-label`}>
            {[
                `Showing ${rangeStart} - `,
                `${rangeEnd} of ${safeItemCount} items`
            ].join(` `)}
        </Box>
        <Box as={`--flex --aic --jce flex:1 --pgt-btns --pgt-nav`}>
            <Button 
                type="button"
                aria-label={prevLabel || "Previous page"}
                disabled={totalPages <= 1 || currentVal <= 1}
                onClick={() => handlePage({ id: hash ? _hash(currentVal - 1) : currentVal - 1, label: currentVal - 1})}>{prevLabel || SVGIcons.chevronLeftOutline}</Button>
            <Button 
                type="button"
                aria-label={nextLabel || "Next page"}
                disabled={totalPages <= 1 || pages.length <= 1 || currentVal >= totalPages}
                onClick={() => handlePage({ id: hash ? _hash(currentVal + 1) : currentVal + 1, label: currentVal + 1})}>{nextLabel || SVGIcons.chevronRightOutline}</Button>
        </Box>
    </Box>


}

Pagination.displayName = `Zuz.Pagination`

export default Pagination