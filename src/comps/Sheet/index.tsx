"use client";
import { forwardRef, ReactNode, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { animationTransition } from "../../funs/css";
import { useBase } from "../../hooks";
import { ValueOf, ZuzProps } from "../../types";
import { SHEET, SHEET_ACTION_POSITION, TRANSITION_CURVES, TRANSITIONS } from "../../types/enums";
import { animationProps, BoxProps } from "../../types/interfaces";
import Box from "../Box";
import Button from "../Button";
import Cover from "../Cover";
import Overlay from "../Overlay";
import { SPINNER } from "../Spinner/types";

export type SheetProps = ZuzProps & {
    title?: string,
    message?: string | ReactNode,
    transition?: ValueOf<typeof TRANSITIONS>,
    curve?: ValueOf<typeof TRANSITION_CURVES>,
    speed?: number,
    type?: ValueOf<typeof SHEET>,
    spinner?: ValueOf<typeof SPINNER>,
    loadingMessage?: string,
    actionPosition?: ValueOf<typeof SHEET_ACTION_POSITION>,
    onShow?: () => void,
    onHide?: () => void,
}

export interface SheetActionHandler {
    key?: string,
    label: string, 
    handler?: () => void,
    onClick?: () => void,
}

export interface SheetHandler {
    setLoading: ( mode: boolean ) => void,
    showDialog: ( 
        title : string | ReactNode, 
        message : string | ReactNode, 
        action? : SheetActionHandler[], 
        onShow?: () => void 
    ) => void,
    dialog: ( 
        title : string | ReactNode, 
        message : string | ReactNode, 
        action? : SheetActionHandler[], 
        onShow?: () => void 
    ) => void,
    show: ( message : string | ReactNode, duration?: number, type?: ValueOf<typeof SHEET> ) => void,
    success: ( message : string | ReactNode, duration?: number ) => void,
    error: ( message : string | ReactNode, duration?: number ) => void,
    warn: ( message : string | ReactNode, duration?: number ) => void,
    hide: () => void,
}

/**
 * Sheet component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Sheet isOpen={true} onClose={() => setOpen(false)}>Content here</Sheet>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Sheet isOpen={true} onClose={() => setOpen(false)} position="bottom" size="md" backdrop>Bottom sheet</Sheet>
 * ```
 * @param isOpen - Whether sheet is open
 * @param onClose - Callback function triggered when closing
 * @param position - position prop
 * @param size - Component size
 * @param backdrop - backdrop prop
 */
const Sheet = forwardRef<SheetHandler, SheetProps>((props, ref) => {

    const { 
        title : _title, 
        message, transition, 
        curve, speed, type, actionPosition, spinner, 
        loadingMessage, 
        onShow, onHide,
        ...pops } = props

    const {
        className,
        style,
        rest
    } = useBase(pops as BoxProps)

    const [ title, setTitle ] = useState<string | ReactNode>(_title || ``)
    const [ msg, setMsg ] = useState<string | ReactNode>(message || ``)
    const [ action, setAction ] = useState<SheetActionHandler[] | null>(null)
    const [ sheetType, setSheetType ] = useState<ValueOf<typeof SHEET>>(type || SHEET.Default);
    const sheetID = useId()
    const [ visible, setVisible ] = useState(false)
    const innerRef = useRef<HTMLDivElement>(null);
    const lastTransform = useRef<string | null>(null)
    const [ loading, setLoading ] = useState(false)
    const [ render, setRender ] = useState(true)
    const _render = useRef<ReturnType<typeof setTimeout> | null>(null)
    const sheetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const wobbleStartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const wobbleEndTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const onShowTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const renderMessage = msg

    const clearAllTimers = () => {
        if (sheetTimeoutRef.current) {
            clearTimeout(sheetTimeoutRef.current)
            sheetTimeoutRef.current = null
        }
        if (wobbleStartTimeoutRef.current) {
            clearTimeout(wobbleStartTimeoutRef.current)
            wobbleStartTimeoutRef.current = null
        }
        if (wobbleEndTimeoutRef.current) {
            clearTimeout(wobbleEndTimeoutRef.current)
            wobbleEndTimeoutRef.current = null
        }
        if (onShowTimeoutRef.current) {
            clearTimeout(onShowTimeoutRef.current)
            onShowTimeoutRef.current = null
        }
        if (_render.current) {
            clearTimeout(_render.current)
            _render.current = null
        }
    }

    useEffect(() => {
        return () => {
            clearAllTimers()
        }
    }, [])

    const triggerWobble = (withTransformScale: boolean) => {
        if (wobbleStartTimeoutRef.current) {
            clearTimeout(wobbleStartTimeoutRef.current)
            wobbleStartTimeoutRef.current = null
        }
        if (wobbleEndTimeoutRef.current) {
            clearTimeout(wobbleEndTimeoutRef.current)
            wobbleEndTimeoutRef.current = null
        }
        if (!innerRef.current) return

        if (withTransformScale) {
            lastTransform.current = innerRef.current.style.transform
            innerRef.current.style.transform = ``
        }
        innerRef.current.classList.remove(`--wobble`)

        wobbleStartTimeoutRef.current = setTimeout(() => {
            wobbleStartTimeoutRef.current = null
            if (!innerRef.current) return
            innerRef.current.classList.add(`--wobble`)
            if (withTransformScale) {
                innerRef.current.style.transform = `${lastTransform.current || ``} scale(.9)`.trim()
            }
        }, 50)

        wobbleEndTimeoutRef.current = setTimeout(() => {
            wobbleEndTimeoutRef.current = null
            if (!innerRef.current) return
            innerRef.current.classList.remove(`--wobble`)
            if (withTransformScale) {
                innerRef.current.style.transform = lastTransform.current || ``
            }
        }, 500)
    }

    useImperativeHandle(ref, () => ({
        setLoading(mode: boolean){
            setLoading(mode)
        },
        showDialog( 
            title?: string | ReactNode | null, 
            message?: string | ReactNode | null, 
            action?: SheetActionHandler[],
            onDialogShow?: () => void ){

            if ( sheetTimeoutRef.current ){
                clearTimeout(sheetTimeoutRef.current);
                sheetTimeoutRef.current = null;
                triggerWobble(false);
            }

            setSheetType(SHEET.Dialog)
            if ( message !== undefined && message !== null ) setMsg(message);
            if ( title !== undefined && title !== null ) setTitle(title);
            if ( action ) {
                setAction(action.map((b, idx) => ({
                    ...b,
                    key: b.key || `${sheetID}-act-${idx}`
                })));
            } else {
                setAction(null);
            }
            setVisible(true);

            if (onShowTimeoutRef.current) clearTimeout(onShowTimeoutRef.current);
            if (onDialogShow) {
                onShowTimeoutRef.current = setTimeout(() => {
                    onShowTimeoutRef.current = null;
                    onDialogShow();
                }, 1000);
            }
        },
        dialog( 
            title: string | ReactNode, 
            message: string | ReactNode, 
            action?: SheetActionHandler[],
            onDialogShow?: () => void ){

            if ( sheetTimeoutRef.current ){
                clearTimeout(sheetTimeoutRef.current);
                sheetTimeoutRef.current = null;
                triggerWobble(false);
            }

            setSheetType(SHEET.Dialog)
            setMsg(message);
            setTitle(title);
            if ( action ) {
                setAction(action.map((b, idx) => ({
                    ...b,
                    key: b.key || `${sheetID}-act-${idx}`
                })));
            } else {
                setAction(null);
            }
            setVisible(true);

            if (onShowTimeoutRef.current) clearTimeout(onShowTimeoutRef.current);
            if (onDialogShow) {
                onShowTimeoutRef.current = setTimeout(() => {
                    onShowTimeoutRef.current = null;
                    onDialogShow();
                }, 1000);
            }
        },
        error( message: string | ReactNode, duration?: number){
            this.show( message, duration, SHEET.Error)  
        },
        warn( message: string | ReactNode, duration?: number){
            this.show( message, duration, SHEET.Warn)  
        },
        success( message: string | ReactNode, duration?: number){
            this.show( message, duration, SHEET.Success)  
        },
        show( message: string | ReactNode, duration?: number, type?: ValueOf<typeof SHEET> ){
            
            if ( sheetTimeoutRef.current ){
                clearTimeout(sheetTimeoutRef.current);
                sheetTimeoutRef.current = null;
                triggerWobble(true);
            }              
            
            sheetTimeoutRef.current = setTimeout(() => {
                setVisible(false)
                sheetTimeoutRef.current = null
            }, (duration || 4) * 1000)
            
            setSheetType(type || SHEET.Default)
            setMsg(message);
            setVisible(true);

            onShow?.()

        },
        hide(){
            if (sheetTimeoutRef.current) {
                clearTimeout(sheetTimeoutRef.current);
                sheetTimeoutRef.current = null;
            }
            setVisible(false)
            onHide?.()
        }
    }), [sheetID, onShow, onHide])

    const buildAnimation = useMemo(() => {

        const base = {
            when: visible,
            duration: speed || 0.3,
            delay: 0.1,
        }

        if ( sheetType == SHEET.Dialog){

            if ( transition ){

                const { from, to } = animationTransition(transition, 20)

                return{
                    from, to,
                    curve: curve || TRANSITION_CURVES.EaseInOut,
                    ...base
                }    
            }

            return{
                from: { scale: 0, x: `-50%`, y: `-50%`, opacity: 0 },
                to: { scale: 1, x: `-50%`, y: `-50%`, opacity: 1 },
                curve: TRANSITION_CURVES.Spring,
                ...base
            }
            
        }
        else {
            return {
                from: { scale: 0, x: `-50%`, y: `-10vh`, opacity: 0 },
                to: { scale: 1, x: `-50%`, y: 0, opacity: 1 },
                curve: TRANSITION_CURVES.Spring,
                ...base
            }
        }
    }, [visible, sheetType, speed, transition, curve])

    useEffect(() => {
        if ( _render.current ) {
            clearTimeout(_render.current)
            _render.current = null
        }
        if ( !visible ){
            _render.current = setTimeout(() => {
                _render.current = null
                setRender(false)
            }, 1000)
        }
        else{
            setRender(true)
        }
        return () => {
            if (_render.current) {
                clearTimeout(_render.current)
                _render.current = null
            }
        }
    }, [visible])

    if ( sheetType == SHEET.Dialog ){
        return <>

            <Overlay when={visible} />

            <Box
                role="dialog"
                aria-modal="true"
                {...rest as BoxProps}
                className={`--sheet --sheet-${sheetType.toLowerCase()} ${visible ? `is-visible` : ``} ${className} fixed`.trim()}
                style={style}
                fx={buildAnimation as animationProps}
                ref={innerRef}>

                <Cover when={loading} spinner={spinner} message={loadingMessage} />
                
                {/* Header */}
                <Box className={`--head flex aic rel`}>
                    <Box className={`--${title ? `title` : `dot`} flex aic rel`}>{title || ``}</Box>
                    <Button 
                        type="button"
                        aria-label="Close"
                        onClick={() => {
                            setVisible(false)
                            onHide?.()
                        }}
                        className={`--closer abs`}>&times;</Button>
                </Box>
                {/* Body */}
                <Box className={`--body flex aic rel ${action ? `` : `--no-action`}`.trim()}>
                    {render ? renderMessage : null}
                </Box>
                {/* Footer */}
                { action && <Box className={`--footer flex aic rel ${actionPosition ? actionPosition == SHEET_ACTION_POSITION.Center ? `jcc` : `` : `jce`}`.trim()}>
                    {action.map((a: SheetActionHandler) => <Button 
                        type="button"
                        key={`sheet-${sheetID}-action-${a.key}`}  
                        onClick={() => a.handler ? a.handler() : a.onClick?.()}
                        className={`--action`}>{a.label}</Button>)}
                </Box> }

            </Box>

        </>
    } 

    return <Box
        role="status"
        {...rest as BoxProps}
        className={`--sheet --sheet-${sheetType.toLowerCase()} ${className} abs`.trim()}
        style={style}
        fx={buildAnimation as animationProps}
        ref={innerRef}>
        {visible ? msg : null}
    </Box>
})

export const isSheetHandler = (src: unknown): src is SheetHandler => {
    return typeof src === `object` 
        && null != src 
        && `setLoading` in src
        && `success` in src
        && `error` in src
}


Sheet.displayName = `Zuz.Sheet`

export default Sheet