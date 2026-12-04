"use client";

import { dynamic } from "@zuzjs/core"
import { KeyCode, useShortcuts } from "@zuzjs/hooks"
import { createContext, ReactNode, Ref, useCallback, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react"
import { useFx } from "../../hooks"
import useBase from "../../hooks/useBase"
import { useTheme } from "../../hooks/useColorScheme"
import { BoxProps, ValueOf } from "../../types"
import { DIALOG, SHEET, TRANSITION_CURVES, TRANSITIONS, Variant } from "../../types/enums"
import Box from "../Box"
import Cover from "../Cover"
import Form from "../Form"
import { ValidationResult } from "../Form/types"
import { layerManager } from "../layer_manager"
import Overlay from "../Overlay"
import { SPINNER } from "../Spinner/types"
import DialogBody from "./body"
import DialogFooter from "./footer"
import DialogHead from "./head"
import { DialogActionHandler, DialogContextType, DialogHandler, DialogProps } from "./types"

export const DialogContext = createContext<DialogContextType | null>(null)
export const useDialogDirty = () => useContext(DialogContext)

/**
 * Dialog component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Dialog title="Confirm" message="Are you sure?" action={[{ label: "OK" }, { label: "Cancel" }]} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Dialog title="Save Changes?" message="Your edits will be lost" type="warning" action={[{ label: "Save", handler: () => {} }, { label: "Discard" }]} onShow={() => console.log("shown")} />
 * ```
 * @param title - Title text or element
 * @param message - Message text or element
 * @param type - Component or input type
 * @param action - action prop
 * @param onShow - Callback function triggered when showing
 */
const Dialog = ({
    ref,
    ...props
} : DialogProps & {
    index?: number,
    onClose?: (id: number) => void,
    ref?: Ref<DialogHandler>
}) => {

    const { 
        index = 0, 
        id, 
        title: _title,
        description: _description,
        titleAlignment,
        message,
        content,
        transition,
        curve,
        speed,
        delay,
        type, 
        width,
        action: _action,
        actionPosition,
        spinner,
        loadingMessage,
        variant,
        inBackground,
        forceClose,
        forceLoading,
        useForm,
        formProps,
        noHead,
        withClass = ``,
        hideOnClickOutside = true,
        onConfirm,
        onCancel,
        onClose,
        onShow,
        onHide,
        confirmClose,
        dirty,
        onBeforeClose,
        requestClose,
        ...pops
    } = props

    const reactId = useId()
    const dialogID = useMemo(() => reactId.replace(/:/g, ""), [reactId])
    const titleId = `dialog-title-${dialogID}`
    const [ title, setTitle ] = useState<string | ReactNode>(_title ?? ``)
    const [ description, setDescription ] = useState<string | ReactNode>(_description ?? ``)
    const [ msg, setMsg ] = useState<string | ReactNode>(content ?? message ?? ``)
    const [ dialogType, setDialogType ] = useState<ValueOf<typeof DIALOG>>(type || DIALOG.Dialog);
    const [ visible, setVisible ] = useState(false)
    const [ render ] = useState(true)
    const [ action, setAction ] = useState<DialogActionHandler[] | null>(() => {
        if (!_action) return null;
        return _action.map((a, i) => ({
            ...a,
            key: a.key || `${dialogID}-action-${i}`
        }));
    })
    const [ loading, setLoading ] = useState(false)
    const [ isDirty, setIsDirty ] = useState(false)
    const isDirtyRef = useRef(false)
    const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const { 
        variant: themeVariant,
        spinner: themeSpinner,
        dialog: themeDialog,
    } = useTheme(true)!
    const _variant = variant || themeDialog?.variant || themeVariant || Variant.Small
        
    const {
        style,
        className,
        rest
    } = useBase(pops)

    const innerRef = useRef<HTMLDivElement>(null);

    const dialogAnimation = useFx({
        when: visible,
        duration: speed ?? themeDialog?.speed ?? 0.3,
        delay: delay ?? themeDialog?.delay ?? 0.1,
        transition: transition || themeDialog?.transition || TRANSITIONS.SlideInBottom,
        curve: curve || themeDialog?.curve || TRANSITION_CURVES.EaseInOut,
        watch: [`scale`]
    })

    const markDirty = useCallback((d: boolean) => {
        isDirtyRef.current = d
        setIsDirty(d)
    }, [])

    useEffect(() => {
        if (dirty !== undefined) markDirty(dirty)
    }, [dirty, markDirty])

    const contextValue = useMemo<DialogContextType>(() => ({
        setDirty: markDirty,
        isDirty,
    }), [isDirty, markDirty])

    const closeDialog = useCallback(() => {
        if (autoHideTimerRef.current) {
            clearTimeout(autoHideTimerRef.current)
            autoHideTimerRef.current = null
        }
        setVisible(false)
        isDirtyRef.current = false
        setIsDirty(false)
        onClose?.(id ?? -1)
        onCancel?.()
        onHide?.()
    }, [id, onClose, onCancel, onHide])

    const tryClose = useCallback(() => {
        if (confirmClose && isDirtyRef.current && onBeforeClose) {
            onBeforeClose(closeDialog)
        } else {
            closeDialog()
        }
    }, [confirmClose, onBeforeClose, closeDialog])

    const closeDialogRef = useRef(closeDialog)
    closeDialogRef.current = closeDialog
    const tryCloseRef = useRef(tryClose)
    tryCloseRef.current = tryClose
    const onShowRef = useRef(onShow)
    onShowRef.current = onShow

    const stableLayerCloser = useCallback(() => {
        closeDialogRef.current()
    }, [])

    const shortcutsConfig = useMemo(() => [
        { 
            keys: [KeyCode.Escape], 
            callback: () => {
                if (layerManager.isTop(stableLayerCloser)) tryCloseRef.current();
            }
        }
    ], [stableLayerCloser]);

    useShortcuts(shortcutsConfig)

    useImperativeHandle(ref, () => {
        const showToast = (messageContent: string | ReactNode, duration?: number, nextType: ValueOf<typeof SHEET> = SHEET.Default) => {
            if (autoHideTimerRef.current) {
                clearTimeout(autoHideTimerRef.current)
                autoHideTimerRef.current = null
            }
            setDialogType(nextType)
            setMsg(messageContent)
            setVisible(true)
            if (duration && duration > 0) {
                autoHideTimerRef.current = setTimeout(() => {
                    closeDialogRef.current()
                }, duration)
            }
        }

        return {
            setLoading: (mode: boolean) => setLoading(mode),
            dialog: (nextTitle, nextMessage, nextActions, onShowCb) => {
                setDialogType(DIALOG.Dialog)
                setTitle(nextTitle)
                setMsg(nextMessage)
                setAction(nextActions ? nextActions.map((a, i) => ({
                    ...a,
                    key: a.key || `${dialogID}-action-${i}`
                })) : null)
                setVisible(true)
                if (onShowCb) {
                    if (showTimerRef.current) clearTimeout(showTimerRef.current)
                    showTimerRef.current = setTimeout(() => {
                        onShowCb()
                    }, 500)
                }
            },
            show: (messageContent, duration, nextType) => showToast(messageContent, duration, nextType ?? SHEET.Default),
            success: (messageContent, duration) => showToast(messageContent, duration, SHEET.Success),
            error: (messageContent, duration) => showToast(messageContent, duration, SHEET.Error),
            warn: (messageContent, duration) => showToast(messageContent, duration, SHEET.Warn),
            hide: () => closeDialogRef.current(),
        }
    }, [dialogID])

    useEffect(() => {
        setTitle(_title ?? ``)
    }, [_title])

    useEffect(() => {
        setDescription(_description ?? ``)
    }, [_description])

    useEffect(() => {
        setMsg(content ?? message ?? ``)
    }, [content, message])

    useEffect(() => {
        if (type) setDialogType(type)
    }, [type])

    useEffect(() => {
        if (!_action) {
            setAction(null)
            return
        }
        setAction(_action.map((a, i) => ({
            ...a,
            key: a.key || `${dialogID}-action-${i}`
        })))
    }, [_action, dialogID])
    
    useEffect(() => {
        setVisible(true);

        showTimerRef.current = setTimeout(() => {
            onShowRef.current?.()
        }, 500)

        return () => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current)
                showTimerRef.current = null
            }
            if (autoHideTimerRef.current) {
                clearTimeout(autoHideTimerRef.current)
                autoHideTimerRef.current = null
            }
        }
    }, [])

    useEffect(() => {
        if (forceClose) {
            closeDialogRef.current();
        }
    }, [forceClose]);

    useEffect(() => {
        if (requestClose !== undefined) tryCloseRef.current();
    }, [requestClose]);

    useEffect(() => {
        if ( undefined != forceLoading ) setLoading(forceLoading)
    }, [forceLoading]);

    useEffect(() => {
        if ( visible ){
            layerManager.push(stableLayerCloser)
        }else{
            layerManager.pop(stableLayerCloser)
        }
        return () => layerManager.pop(stableLayerCloser)
    }, [visible, stableLayerCloser])

    const baseZIndex = useMemo(() => 10000 + (index * 10), [index]);

    const _dialog = <Box
        role="dialog"
        aria-modal="true"
        aria-labelledby={!noHead && title ? titleId : undefined}
        as={`--dialog --${(dialogType ?? DIALOG.Default).toLowerCase()} ${visible ? `--visible` : ``} ${className} ${withClass} fixed abc`.trim()}
        style={{
            ...style,
            ...dialogAnimation.style,
            zIndex: baseZIndex + 1,
            pointerEvents: inBackground == true ? 'none' : 'auto',
            width: width || `auto`,
            ...(inBackground == true ? {
                scale: `0.92`,
                filter: `blur(2px)`
            } : {})
        }}
        {...rest as BoxProps}
        ref={innerRef}>
            

        {!noHead && <DialogHead
            title={title} 
            titleId={titleId}
            description={description}
            titlePosition={titleAlignment || themeDialog?.titleAlignment || `center`}
            onClose={tryClose} />}

        <DialogBody
            message={msg}
            render={render}
            action={action} />

        {action && action.length > 0 && <DialogFooter
            variant={_variant}
            action={action} 
            dialogID={dialogID} 
            useForm={useForm}
            actionPosition={actionPosition} />}

        <Cover when={loading} spinner={spinner || themeDialog?.spinner || themeSpinner?.type || SPINNER.Simple} message={loadingMessage || themeDialog?.loadingMessage} />

    </Box>

    return <DialogContext.Provider value={contextValue}><>
        <Overlay 
            onClick={() => {
                if (visible && hideOnClickOutside) tryClose()
            }}
            style={{ zIndex: baseZIndex }}
            when={visible} />
        
        { useForm ? <Form 
            {...formProps}
            onSubmit={((data: dynamic, result: ValidationResult) => {
                formProps?.onSubmit?.(data as any, result as any);
                onConfirm?.(data, result);
            }) as any}>{_dialog}</Form> : _dialog}
    </></DialogContext.Provider>

}

Dialog.displayName = `Zuz.Dialog`

export default Dialog