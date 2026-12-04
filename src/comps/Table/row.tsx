"use client";
import { useDelayed } from "@zuzjs/hooks";
import { Fragment, useEffect, useMemo, useRef } from "react";
import { dynamic } from "../../types";
import { CHECKBOX, TRANSITION_CURVES, TRANSITIONS } from "../../types/enums";
import { animationProps } from "../../types/interfaces";
import Box from "../Box";
import CheckBox from "../CheckBox";
import { CheckboxHandler } from "../CheckBox/types";
import Text from "../Text";
import TColumn from "./col";
import type { Column, Row } from "./types";

const getNestedValue = (obj: dynamic, path: string) =>
    path.split(".").reduce((acc: any, k) => acc?.[k], obj);

const TRow = <T, >(props: Row<T>) => {

    const { 
        index, pubsub, schema, data, ids, styles, animate, sortBy, sortDir, selectable, selected, tableRef, loading, rowClassName, 
        onSort, onRowClick, onSelect, onContextMenu } = props
    const mounted = useDelayed()
    const _animation = useMemo(() => ({
        transition: TRANSITIONS.SlideInBottom,
        curve: TRANSITION_CURVES.EaseInOut,
        delay: .02 * (index + 1),
    } as animationProps), [index])
    const checkbox = useRef<CheckboxHandler>(null)
    
    const handleSelector = (chk: boolean, id: string | number | readonly string[]) => {
        if ( index === -1 ){
            pubsub.emit(`ALL_ROWS_${chk ? `CHECKED` : `UNCHECKED`}`, chk)
        }
        else {
            if ( onSelect && data !== undefined ) onSelect(data, chk)
            pubsub.emit(`ROW_${chk ? `CHECKED` : `UNCHECKED`}`, chk, id)
        }
    }

    const Selector = (idx: number, id: string, value: string) => <TColumn 
        idx={idx} 
        id={id} 
        as={`--selector`}
        pubsub={pubsub}
        onClick={(e) => e.stopPropagation()}
        value={<CheckBox 
            value={value} 
            ref={checkbox} 
            checked={idx > -1 ? Boolean(selected) : undefined}
            onSwitch={handleSelector} 
            type={CHECKBOX.Default} />}  />

    useEffect(() => {
        if (loading && index > -1) return;

        const onRowChecked = (mod: boolean) => {
            checkbox.current?.setChecked(mod, false)
        }
        const onRowUnchecked = () => {
            let anyChecked = false
            if ( tableRef?.current ) {
                tableRef.current.querySelectorAll(`.--row`).forEach((e) => {
                    const _row = e as HTMLDivElement
                    if ( !_row.classList.contains(`--row-head`) ){
                        const _checkbox = _row.querySelector(`.--selector input[type=checkbox]`) as HTMLInputElement | null
                        if ( _checkbox && _checkbox.checked && !anyChecked )
                            anyChecked = _checkbox.checked
                    }
                }) 
            }
            checkbox.current?.setChecked(anyChecked, false)
        }
        const onAllRowsChecked = (mod: boolean) => {
            checkbox.current?.setChecked(mod, false)
            if ( onSelect && data !== undefined ) onSelect(data, mod)
        }

        const onAllRowsUnchecked = (mod: boolean) => {
            checkbox.current?.setChecked(mod, false)
            if ( onSelect && data !== undefined ) onSelect(data, mod)
        }

        if ( index === -1 ){
            pubsub.on(`ROW_CHECKED`, onRowChecked)
            pubsub.on(`ROW_UNCHECKED`, onRowUnchecked)
            return () => {
                pubsub.off(`ROW_CHECKED`, onRowChecked)
                pubsub.off(`ROW_UNCHECKED`, onRowUnchecked)
            }
        } else {
            pubsub.on(`ALL_ROWS_CHECKED`, onAllRowsChecked)
            pubsub.on(`ALL_ROWS_UNCHECKED`, onAllRowsUnchecked)
            return () => {
                pubsub.off(`ALL_ROWS_CHECKED`, onAllRowsChecked)
                pubsub.off(`ALL_ROWS_UNCHECKED`, onAllRowsUnchecked)
            }
        }

    }, [data, index, loading, onSelect, pubsub, tableRef])

    const isClickableDataRow = index > -1 && !loading && Boolean(onRowClick);

    return <Box 
        role="row"
        onContextMenu={index > -1 && !loading && onContextMenu && data !== undefined ? (e) => onContextMenu(e, data) : undefined}
        onClick={isClickableDataRow && data !== undefined ? (e) => onRowClick?.(e, data) : undefined}
        {...( animate ? { fx: { ..._animation, when: mounted } } : {} )}
        as={`--row flex aic ${isClickableDataRow ? `--row-clickable` : ``} ${index === -1 ? `--row-head` : ``} ${selected ? `--selected-row` : ``} ${rowClassName || ``}`}>
        
        {/* Header */}
        {index === -1 && schema.map((c: Column<T>, i: number) => {
            const { renderWhenHeader, render, value, onSort: colOnSort, ...cc } = c 
            return <Fragment key={`--col-${c.id}`}>
                {selectable && i === 0 && Selector(-1, `--selector-${c.id}`, `all`)}
                <TColumn 
                    {...cc}
                    idx={-1}
                    onSort={(col, dir) => {
                        onSort?.(col, dir);
                        colOnSort?.(col, dir);
                    }}
                    sortBy={sortBy}
                    sortDir={sortDir}
                    value={value as string} 
                    pubsub={pubsub}
                    style={styles[c.id]} />
            </Fragment>
        })}        

        {/* Data */}
        {loading && index > -1 && <Box role="cell" as={`--col`}><Text as={`opacity:0`}>...</Text></Box>}
        {!loading && index > -1 && ids && data && schema.map((c: Column<T>, i: number) => {
            const colKey = String(c.id);
            const cellValue = c.render
                ? c.render(data, index)
                : (colKey.includes(`.`) ? getNestedValue(data as dynamic, colKey) : (data as dynamic)[c.id]);
            return <Fragment key={`--${colKey}-val-${i}`}>
                {selectable && i === 0 && Selector(i, `--selector-${c.id}`, colKey)}
                {ids.includes(colKey) ? <TColumn 
                    pubsub={pubsub}
                    idx={i} 
                    id={colKey}
                    style={styles[colKey]}
                    value={cellValue} 
                /> : null}
            </Fragment>
        })}
    </Box>

}

TRow.displayName = `Zuz.Row`

export default TRow