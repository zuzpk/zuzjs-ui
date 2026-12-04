"use client";
import { forwardRef, useEffect, useState } from "react";
import { Position, TRANSITION_CURVES, Variant } from "../../types/enums";
import Button from "../Button";
import Flex from "../Flex";
import Text from "../Text";
import { CookieConsentProps } from "./types";

/**
 * CookiesConsent component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <CookiesConsent message="We use cookies to enhance your experience" onAccept={() => console.log("accepted")} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <CookiesConsent title="Cookie Policy" message="Help us improve..." acceptLabel="I agree" rejectLabel="Decline" onAccept={() => {}} onReject={() => {}} />
 * ```
 * @param message - Message text or element
 * @param onAccept - onAccept prop
 * @param title - Title text or element
 * @param acceptLabel - acceptLabel prop
 * @param rejectLabel - rejectLabel prop
 */
const CookiesConsent = forwardRef<HTMLDivElement, CookieConsentProps>((props, ref) => {

    const [ accepted, setAccepted ] = useState<`pending` | `accepted` | `rejected` | `wait`>(`wait`)
    const { title, message, acceptLabel, rejectLabel, position, variant, onAccept, onReject } = props

    const handleAction = async (action: 1 | 0) => {
        setAccepted(action == 1 ? `accepted` : `rejected`)
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                window.localStorage.setItem('--ccnt', String(action))
            }
        } catch {
            // Ignore storage errors (private browsing / quota / SSR)
        }
        if ( action == 0 ) onReject?.()
        if ( action == 1 ) onAccept?.()
    }

    useEffect(() => {
        try {
            const action = typeof window !== "undefined" && window.localStorage
                ? window.localStorage.getItem('--ccnt')
                : null
            setAccepted(action ? (action == `1` ? `accepted` : `rejected`) : `pending`)
        } catch {
            setAccepted(`pending`)
        }
    }, [])

    return <Flex
        ref={ref}
        cols
        fx={{
            from: { x: position === Position.Right ? 1000 : -1000 },
            to: { x: 0 },
            when: accepted == `pending`,
            curve: TRANSITION_CURVES.EaseInOut,
            duration: 0.5,
            delay: accepted === `pending` ? 3 : 0
        }}
        as={`--cookie-consent --${variant ?? Variant.Medium} --${accepted} --${position || Position.Left}`}>
        <Text as={`--title`}>{title || `This site uses cookies`}</Text>
        <Text as={`--message`}>{message || `We and selected third parties use cookies (or similar technologies) for technical purposes, to enhance and analyze site usage, to support our marketing efforts`}</Text>
        <Flex aic as={`--footer flex aic`}>
            <Button 
                variant={variant}
                onClick={() => handleAction(1)}
                as={`--accept`}>{acceptLabel || `Accept All`}</Button>
            <Button 
                kind={`outline`}
                variant={variant}
                onClick={() => handleAction(0)}
                as={`--reject`}>{rejectLabel || `Cancel`}</Button>
        </Flex>
    </Flex>

})

CookiesConsent.displayName = `Zuz.CookiesConsent`

export default CookiesConsent;