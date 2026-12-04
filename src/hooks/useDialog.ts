import { dynamic } from "@zuzjs/core";
import { useContext } from "react";
import { DialogProps } from "../comps/Dialog/types";
import { LayersContext } from "../comps/Layers";
import { DIALOG, DialogController } from "../types";

const useDialog = () => {

    const ctx = useContext(LayersContext);

    if (!ctx) throw new Error('useDialog must be used inside <LayersProvider>');

    const clearAll = () => ctx.clear(`dialog`)

    const hide = (id: number) => ctx.remove(id)

    const setLoading = (id: number, mode: boolean) => ctx.loading(id, mode)
    const setDirty = (id: number, dirty: boolean) => ctx.update(id, { dirty })

    const show = (pops : Omit<DialogProps, `id`>) : DialogController => {
        const id = ctx.add({ 
            type: `dialog`,
            props: { ...pops, type: DIALOG.Dialog }
        })
        return {
            id,
            setLoading: (mod) => setLoading(id, mod),
            setDirty: (dirty) => setDirty(id, dirty),
            hide: () => hide(id)
        }
    }

    const confirm = (pops : Omit<DialogProps, `id` | `onShow` | `onHide`> & {
        confirmLabel?: string,
        cancelLabel?: string,
    }) : DialogController => {
        const { confirmLabel, cancelLabel, ...poops } = pops;
        const id = ctx.add({ 
            type: `dialog`,
            props: { 
                ...poops, 
                type: DIALOG.Confirm,
                action: pops.action ?? [
                    { 
                        label: cancelLabel ?? `Cancel`, 
                        kind: `ghost`,
                        onClick: () => {
                            pops.onCancel?.();
                            hide(id);
                        }
                    }, 
                    { 
                        label: confirmLabel ?? `Confirm`, 
                        kind: `solid`,
                        type: `submit`,
                        onClick: (data?: dynamic) => {
                            pops.onConfirm?.(data);
                        }
                    }
                ]
            }
        })
        return {
            id,
            setLoading: (mod) => setLoading(id, mod),
            setDirty: (dirty) => setDirty(id, dirty),
            hide: () => hide(id)
        }
    }

    return {
        clearAll,
        show,
        confirm,
        hide
    }

}

export default useDialog