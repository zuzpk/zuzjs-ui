"use client";
import { KeyboardEvent, useId } from "react";
import { Variant } from "../../types";
import { StepsProps } from "./types";
import { useBase } from "../../hooks";
import Flex from "../Flex";
import Text from "../Text";
import SVGIcons from "../svgicons";

const Steps = ({
    ref, 
    ...props
} : StepsProps) => {

    const {
        steps,
        current = 0,
        variant = Variant.Medium,
        direction = 'horizontal',
        showNumber = true,
        clickable = false,
        onChange,
        ...pops
    } = props

    const { className, style, rest } = useBase(pops)
    const _id = useId()
    const isVertical = direction === 'vertical'

    return <Flex
        role="list"
        {...rest as any}
        ref={ref}
        aic={!isVertical}
        cols={isVertical}
        style={style}
        as={`--stepper --${variant} --steps-${direction} ${className}`.trim()}>

        {steps.map((step, index) => {
            const isCurrent = current === index
            const isDisabled = step.disabled === true
            const isError = step.error === true
            const canClick = clickable && !isDisabled

            const handleSelect = () => {
                if (!canClick) return
                onChange?.(index, step)
            }

            const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
                if (!canClick) return
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onChange?.(index, step)
                }
            }

            const indicator = step.completed
                ? SVGIcons.check
                : step.icon !== undefined && step.icon !== null
                    ? step.icon
                    : showNumber
                        ? (step.index ?? index + 1)
                        : null

            return <Flex 
                role="listitem"
                aria-current={isCurrent ? "step" : undefined}
                aria-disabled={isDisabled || undefined}
                tabIndex={canClick ? 0 : undefined}
                onClick={canClick ? handleSelect : undefined}
                onKeyDown={canClick ? handleKeyDown : undefined}
                key={`step-${index}-${_id}`}
                as={`--step-item ${step.completed ? `--completed` : ``} ${isCurrent ? `--current` : ``} ${isError ? `--error` : ``} ${isDisabled ? `--disabled` : ``} ${canClick ? `--clickable` : ``}`.trim()}
                aic gap={10}>
                    <Flex as={`--step --round`} aic jcc>
                        {indicator}
                    </Flex>
                    {(step.label || step.description) && <Flex cols as={`--step-content`}>
                        { step.label && <Text as={`--step-label`}>{step.label}</Text> }
                        { step.description && <Text as={`--step-description`}>{step.description}</Text> }
                    </Flex>}
                    {steps[index+1] ? <Flex as={`--step-line`} /> : null}
            </Flex>
        })}

    </Flex>


}

export default Steps