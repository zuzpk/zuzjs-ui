"use client"
import { _, withPost } from "@zuzjs/core";
import { addPropsToChildren } from "@zuzjs/core/react";
import { KeyboardEventHandler, Ref, startTransition, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import useBase from "../../hooks/useBase";
import useToast from "../../hooks/useToast";
import { BoxProps, dynamic, FormInputs } from "../../types";
import { FORMVALIDATION } from "../../types/enums";
import Box from "../Box";
import { ButtonHandler } from "../Button/types";
import Cover from "../Cover";
import { useDialogDirty } from "../Dialog";
import { useDrawerDirty } from "../Drawer";
import { isSheetHandler } from "../Sheet";
import { FormProvider, useFormActions, useFormIsDirty } from "./context";
import { FormDataResult, FormHandler, FormProps, ValidationResult } from "./types";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const escapeSelectorValue = (value: string) => {
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
        return CSS.escape(value);
    }
    return value.replace(/["\\]/g, "\\$&");
};

const parseDateAtMidnight = (raw: unknown): Date | null => {
    if (raw instanceof Date) {
        if (isNaN(raw.getTime())) return null;
        const d = new Date(raw.getTime());
        d.setHours(0, 0, 0, 0);
        return d;
    }
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymd) {
        const d = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
        d.setHours(0, 0, 0, 0);
        return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(trimmed);
    if (isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    return d;
};

const unflatten = (data: any) => {
    const result: any = {};
    if (!data || typeof data !== "object") return result;
    for (const key of Object.keys(data)) {
        const keys = key.split(/[\[\]]+/).filter(Boolean);
        if (keys.length === 0 || keys.some(part => FORBIDDEN_KEYS.has(part))) {
            continue;
        }
        keys.reduce((acc, part, i) => {
            if (i === keys.length - 1) {
                acc[part] = data[key];
            } else {
                // If the next part is a number, create an array, otherwise an object
                const nextIsNumber = !isNaN(Number(keys[i + 1]));
                acc[part] = acc[part] || (nextIsNumber ? [] : {});
            }
            return acc[part];
        }, result);
    }
    return result;
};

const FormInternal = ({ ref, ...props }: FormProps & { ref?: Ref<FormHandler> }) => {
    const { 
        schema, name, cover, spinner, errors, action, children, 
        withData, beforeSubmit, onSubmit, onError, onSuccess, resetOnSuccess, ...pops 
    } = props;

    const { className, style, rest } = useBase<"div">(pops);
    const [loading, setLoading] = useState(false);
    const innerRef = useRef<HTMLDivElement>(null);
    const toast = useToast();
    const actions = useFormActions();
    const isDirty = useFormIsDirty();
    const dialogDirty = useDialogDirty()
    const drawerDirty = useDrawerDirty()
    const submit = useRef<ButtonHandler>(null)
    const submitCleanupsRef = useRef<(() => void)[]>([])

    const _nodes = useCallback((query: string) => 
        innerRef.current ? innerRef.current.querySelectorAll(query) : [], []);

    const _getFields = (el: any) => {
        return {
            name: el.name || el.getAttribute(`name`) || el.getAttribute(`data-name`),
            required: el.required ? true 
                : el.getAttribute(`data-required`) ? el.getAttribute(`data-required`) == `true` : false,
            with: el.with || el.getAttribute(`with`)
        }
    }

    const _getPinValue = (el: any) => {
        const _pin : string[] = []
        el.querySelectorAll(`.--input`).forEach((input : HTMLInputElement) => {
            _pin.push(input.value)
        })
        return _pin.join('')
    }

    const _getValFromNode = useCallback((el: any, fieldName?: string) => {
        const snapshotValues = actions?.getSnapshot()?.values;
        if (fieldName && snapshotValues && Object.prototype.hasOwnProperty.call(snapshotValues, fieldName)) {
            const ctxVal = snapshotValues[fieldName];
            if (ctxVal !== undefined) {
                if (typeof ctxVal === "object" && ctxVal !== null) {
                    return ctxVal;
                }
                if (el.closest?.(".--date-picker")) {
                    return ctxVal;
                }
            }
        }
        if ( el.classList.contains('--otp') ){
            return _getPinValue(el)
        }
        if ( el.classList.contains('--select') ){
            return el.querySelector('button.--selected')?.dataset.value 
        }
        if ( el.classList.contains('--checkbox') || el.getAttribute("type") === `checkbox` ){
            return el.checked
        }
        if ( el.getAttribute("type") === `radio` ){
            return el.checked ? el.value : ``
        }
        return el.value
    }, [actions]);

    // Validation logic
    const _validate = useCallback((el: any): { valid: boolean; error?: string } => {

        const { 
            name : fieldName, 
            required, 
            with: withAttr 
        } = _getFields(el)

        // Resolve Value first
        const val = _getValFromNode(el, fieldName)

        // Custom Schema Check (Priority)
        if (schema && fieldName && schema[fieldName]) {
            const allValues = actions?.getSnapshot()?.values ?? {};
            const customResult = schema[fieldName](val, allValues);
            if (customResult === false || typeof customResult === "string") {
                return {
                    valid: false,
                    error: typeof customResult === "string" ? customResult : undefined,
                };
            }
        }

        // Native / FORMVALIDATION checks
        if (required) {
            if ((el.type === 'checkbox' || el.classList.contains('--checkbox')) && !el.checked) return { valid: false };
            if (el.type === 'radio' && !el.checked) return { valid: false };
            if (el.classList.contains('--select') && (val === '-1' || !val)) return { valid: false };
            if (val === undefined || val === null || val === '') return { valid: false };
            if (typeof val === 'object' && 'start' in val && 'end' in val && (!val.start || !val.end)) return { valid: false };
        }

        if (withAttr && (required || (val !== "" && val !== null && val !== undefined))) {
            const normalizedWith = withAttr.includes('@') ? 
                withAttr.split('@')[0] == `match` ? FORMVALIDATION.MatchField
                    : withAttr.split('@')[0] 
                        : withAttr;
            switch (normalizedWith.toUpperCase()) {
                case FORMVALIDATION.IPV4: return { valid: _(val).isIPv4() };
                case FORMVALIDATION.IPV6: return { valid: _(val).isIPv6() };
                case FORMVALIDATION.Email: return { valid: _(val).isEmail() };
                case FORMVALIDATION.Uri: try { new URL(val); return { valid: true }; } catch { return { valid: false }; }
                case FORMVALIDATION.MatchField: {
                    const [ , field, condition ] = withAttr.split(`@`)
                    if (!field || !field.trim()) return { valid: false }
                    const _el = innerRef.current?.querySelector<FormInputs>(`[name="${escapeSelectorValue(field.trim())}"]`)
                    if ( !_el ) return { valid: false }

                    switch( condition || `direct-match` ){
                        //Self should not empty
                        case "if-not-empty":
                            if (_el && !_(_el.value).isEmpty() && _el.value != el.value ){
                                return { valid: false };
                            }
                            break;
                        case "direct-match":
                            if( 
                                _el &&
                                _el.classList.contains(`--otp`) && 
                                el.classList.contains(`--otp`) &&
                                _getPinValue(_el) != _getPinValue(el)
                            ){
                                return { valid: false }
                            }
                            else if ( _el && _el.value != el.value ){
                                return { valid: false }
                            }
                            break;
                    }
                    break;
                }
                case FORMVALIDATION.MinDateToday: {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const inputDate = parseDateAtMidnight(val);
                    return { valid: Boolean(inputDate && inputDate >= today) };
                }
                case FORMVALIDATION.MinDate: {
                    const minDate = parseDateAtMidnight(withAttr.split('@')[1]);
                    const inputMinDate = parseDateAtMidnight(val);
                    return { valid: Boolean(minDate && inputMinDate && inputMinDate >= minDate) };
                }
                case FORMVALIDATION.MaxDate: {
                    const maxDate = parseDateAtMidnight(withAttr.split('@')[1]);
                    const inputMaxDate = parseDateAtMidnight(val);
                    return { valid: Boolean(maxDate && inputMaxDate && inputMaxDate <= maxDate) };
                }
                case FORMVALIDATION.GreaterThan: {
                    const gtField = withAttr.split('@')[1];
                    if (!gtField || !gtField.trim()) return { valid: false };
                    const gtEl = innerRef.current?.querySelector<FormInputs>(`[name="${escapeSelectorValue(gtField.trim())}"]`);
                    if (gtEl) {
                        const gtVal = +gtEl.value;
                        const numVal = +val;
                        if (isNaN(numVal) || isNaN(gtVal) || numVal <= gtVal) {
                            return { valid: false };
                        }
                    }
                    break;
                }
                
            }
        }

        return { valid: true };

    }, [schema, actions, _getValFromNode]);

    const _buildFormData = useCallback(() : FormDataResult => {

        const data : ValidationResult = {}
        const flatPayload: dynamic = { ...(actions?.getSnapshot().values || {}) };
        const errorBatch: Record<string, string | null> = {};
        const processedRadios = new Set<string>();
        let firstErrorEl: HTMLElement | null = null;
        let _errorMsg: string | null = null

        _nodes("[name]").forEach((el: any) => {

            const { 
                name : fieldName, 
                required, 
                with: withAttr 
            } = _getFields(el)

            if (!fieldName) return;

            if (el.type === "radio") {
                if (!el.checked) {
                    const hasChecked = innerRef.current?.querySelector(
                        `input[type="radio"][name="${escapeSelectorValue(fieldName)}"]:checked`
                    );
                    if (hasChecked || processedRadios.has(fieldName)) {
                        return;
                    }
                }
                processedRadios.add(fieldName);
            }

            const shouldValidate = Boolean(required || withAttr || schema?.[fieldName]);
            const result = shouldValidate ? _validate(el) : { valid: true };
            const isValid = result.valid;
            const value = _getValFromNode(el, fieldName)

            data[fieldName] = { valid : isValid, value }
            flatPayload[fieldName] = value;
            errorBatch[fieldName] = isValid ? null : (result.error || errors?.[fieldName] || "Invalid");

            if (!isValid) {
                el.classList.add("--with-error");
                if (!firstErrorEl) {
                    firstErrorEl = el;
                    _errorMsg = result.error || errors?.[fieldName] || null;
                }
            } else {
                el.classList.remove("--with-error");
            }

        });

        actions?.setFieldErrors(errorBatch);

        if ( firstErrorEl ){
            const _nxt = (firstErrorEl as HTMLElement)
            if ( _nxt.classList.contains(`--otp`) ){
                for( const i  of Array.from(_nxt.querySelectorAll(`.--input`))){
                    const input = i as HTMLInputElement
                    if ( input.value == `` ) {
                        input.focus()
                        break;
                    }
                }
            }
            else
                _nxt.focus()
        }

        const nestedPayload = unflatten(flatPayload);

        return {
            error: firstErrorEl != null,
            errorMsg: _errorMsg || `Fix errors to continue...`,
            data, 
            payload: nestedPayload
        }

    }, [actions, errors, schema, _nodes, _validate, _getValFromNode])

    const _onSubmit = useCallback((more: dynamic = {}) => {
        
        const { error, errorMsg, payload, data } = _buildFormData()

        if ( error ){
            toast.error(errorMsg)
            return
        }

        const mergedPayload = { ...withData, ...payload, ...(more && typeof more === "object" ? more : {}) };
        beforeSubmit?.(mergedPayload, data);

        if (action) {
            startTransition(async () => {
                setLoading(true);
                try {
                    const res: dynamic = await withPost(action, mergedPayload);
                    setLoading(false);
                    if (resetOnSuccess) actions?.reset();
                    onSuccess?.(res, mergedPayload);
                    if ( !onSuccess ) toast.success(res?.message || `Redirecting...`)
                } catch (err: any) {
                    setLoading(false);
                    onError ? onError(err, data) : toast.error(err?.message || `Request failed`);
                }
            });
        } else {
            onSubmit?.(payload, data);
        }
    }, [_buildFormData, action, withData, beforeSubmit, onSuccess, onError, resetOnSuccess, onSubmit, actions, toast]);

    const onSubmitRef = useRef(_onSubmit);
    onSubmitRef.current = _onSubmit;

    const cleanupSubmitListeners = useCallback(() => {
        submitCleanupsRef.current.forEach(cleanup => cleanup());
        submitCleanupsRef.current = [];
    }, []);

    const _init = useCallback(() => {
        cleanupSubmitListeners();
        const buttons = _nodes(`[type=submit]`);
        if ( !buttons || buttons.length === 0 ) {
            return;
        }
        submitCleanupsRef.current = Array.from(buttons).map(el => {
            const btn = el as HTMLButtonElement;
            const handleClick = (e: Event) => {
                e.preventDefault();
                onSubmitRef.current();
            };
            btn.addEventListener(`click`, handleClick);
            return () => btn.removeEventListener(`click`, handleClick);
        });
    }, [_nodes, cleanupSubmitListeners]);

    const buildChildren = useMemo(() => addPropsToChildren(
        children, 
        child => child.props.type == `submit`,
        index => ({ ref: submit })
    ), [children])

    useImperativeHandle(ref, () => ({
        setLoading: (m) => setLoading(m),
        submit: (more?: dynamic) => onSubmitRef.current(more),
        init: _init,
        hideError: () => toast.clearAll(),
        getFormData: _buildFormData
    }), [_init, _buildFormData, toast]);

    useEffect(() => {
        _init();
        return cleanupSubmitListeners;
    }, [_init, cleanupSubmitListeners, children]);

    const dialogDirtyRef = useRef(dialogDirty);
    dialogDirtyRef.current = dialogDirty;
    const drawerDirtyRef = useRef(drawerDirty);
    drawerDirtyRef.current = drawerDirty;

    useEffect(() => {
        dialogDirtyRef.current?.setDirty(isDirty);
        drawerDirtyRef.current?.setDirty(isDirty);
    }, [isDirty]);

    useEffect(() => {
        return () => {
            dialogDirtyRef.current?.setDirty(false);
            drawerDirtyRef.current?.setDirty(false);
        };
    }, []);

    const { onKeyDown: restOnKeyDown, ...boxRest } = rest as typeof rest & {
        onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
    };

    const handleFormKeyDown: KeyboardEventHandler<HTMLDivElement> = useCallback((e) => {
        restOnKeyDown?.(e);
        if (e.defaultPrevented || e.key !== "Enter") return;
        const target = e.target as HTMLElement | null;
        if (
            target instanceof HTMLInputElement &&
            !["button", "submit", "reset"].includes(target.type) &&
            innerRef.current?.querySelector(`[type=submit]`)
        ) {
            e.preventDefault();
            onSubmitRef.current();
        }
    }, [restOnKeyDown]);

    const formNameClass = name ? `--form-${name.trim().replace(/\s+/g, "-")}` : "";

    return (
        <Box
            {...(boxRest as BoxProps)}
            ref={innerRef}
            style={style}
            onKeyDown={handleFormKeyDown}
            className={`--form ${formNameClass} flex rel ${className}`.trim()}>
            {!isSheetHandler(cover) && <Cover when={loading} spinner={spinner} {...cover} />}
            {buildChildren}
        </Box>
    );
};

FormInternal.displayName = `Zuz.FormInternal`

// Final Export wrapped in Provider
/**
 * Form component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Form onSubmit={(data) => console.log(data)}><input /></Form>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Form onSubmit={(data) => console.log(data)} validation={{ email: "required" }} onError={() => {}}><input placeholder="Email" /></Form>
 * ```
 * @param onSubmit - Callback function triggered on form submission
 * @param validation - validation prop
 * @param onError - Callback function triggered on error
 */
const Form = (props: FormProps & { ref?: Ref<FormHandler> }) => (
    <FormProvider initialValues={props.withData}>
        <FormInternal {...props} />
    </FormProvider>
);

Form.displayName = `Zuz.Form`

export default Form;