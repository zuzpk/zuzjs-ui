"use client";
import { forwardRef, useId, useImperativeHandle, useState } from "react";
import Box from "../Box";
import Button from "../Button";
import Text from "../Text";
import SVGIcons from "../svgicons";
import { AccordionHandler, AccordionProps } from "./types";

/**
 * Accordion component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Accordion title="Account" message="Manage your profile and security" />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Accordion title="Settings" message="Configure preferences" variant="sm" disabled={false} />
 * ```
 * @param title - Title text or element
 * @param message - Message text or element
 * @param variant - Visual variant or style
 * @param disabled - Whether component is disabled
 */
const Accordion = forwardRef<AccordionHandler, AccordionProps>((props, ref) => {
    
    const { title, message, className, ...rest } = props;
    const [ visible, setVisible ] = useState(false);
    const panelId = useId();

    useImperativeHandle(ref, () => ({
        open: () => setVisible(true),
        close: () => setVisible(false),
    }), []);

    return <Box className={`--accordion flex cols ${className ?? ""}`.trim()} { ...rest }>
        <Button
            type="button"
            aria-expanded={visible}
            aria-controls={panelId}
            onClick={() => setVisible(prev => !prev)}
            className={`--toggle flex aic ${visible ? `--open` : ``}`.trim()}>
            <Text className={`--label flex`}>{title}</Text>
            <Box className={`--arrow flex`}>{visible ? SVGIcons.arrowUp : SVGIcons.arrowDown}</Box>
        </Button>
        <Box
            id={panelId}
            role="region"
            aria-hidden={!visible}
            style={{
                display: 'grid',
                gridTemplateRows: visible ? '1fr' : '0fr',
                transition: 'grid-template-rows 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}>
            <Box style={{ overflow: 'hidden', minHeight: 0 }}>
                <Box className={`--detail`}>{message}</Box>
            </Box>
        </Box>
    </Box>


})

Accordion.displayName = `Zuz.Accordion`

export default Accordion