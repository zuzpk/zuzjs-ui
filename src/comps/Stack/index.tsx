"use client";
import React from "react";
import useBase from "../../hooks/useBase";
import Flex from "../Flex";
import { StackProps } from "./types";

const Stack = ({
    ref,
    ...props
} : StackProps) => {

    const {
        gap,
        width,
        height,
        horizontal = false,
        deck = true,
        deckOffset = 4,
        deckOffsetX = 4,
        deckOffsetY = 4,
        deckBlastRadius = 40,
        deckDirection = "right",
        children,
        ...pops
    } = props

    const {
        style: _style,
        className,
        rest
    } = useBase<"div">(pops)

    const {
        onMouseEnter: externalOnMouseEnter,
        onMouseLeave: externalOnMouseLeave,
        ...restProps
    } = rest
    
    if (deck) {
        const deckWidth = width ?? 200;
        const deckHeight = height ?? 200;
        const totalChildren = React.Children.count(children);
        const dirMultiplier = deckDirection === 'left' ? 1 : -1;
        return <Flex 
            {...restProps as any}
            ref={ref} 
            as={`--stack rel --${horizontal == true ? `h` : `v`} ${className}`.trim()}
            style={{
                width: deckWidth,
                height: deckHeight,
                maxWidth: deckWidth,
                maxHeight: deckHeight,
                ..._style,
                [`--hover-trigger` as any]: 0
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.setProperty('--hover-trigger', `1`);
                externalOnMouseEnter?.(e);
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.setProperty('--hover-trigger', '0');
                externalOnMouseLeave?.(e);
            }}>
            {React.Children.map(children, (child, index) => {
                if (!React.isValidElement(child)) return child;

                // Position index relative to the top card (top-most card factor becomes 0)
                const factor = (index - totalChildren + 1) * dirMultiplier;
                
                // 1. Base Rest Positions (Balanced by the fan direction layout anchor)
                const baseRotate = factor * deckOffset;
                const baseTranslateX = factor * deckOffsetX;
                const baseTranslateY = index * deckOffsetY;
                
                // 2. Hover Lift & Spread Math
                const baseHoverLift = -12; 
                
                // Spreads rotational distribution open wider on hover
                const hoverRotateOffset = factor * (deckOffset * 1.2); 
                
                // Calculates sequential scaling lifts so lower items step up gracefully
                const hoverYOffset = baseHoverLift - ((totalChildren - 1 - index) * (deckBlastRadius * 0.25));
                
                // Pushes items outward symmetrically on X axis depending on direction
                const hoverXOffset = factor * (deckOffsetX * 1.5);

                const childProps = (child as React.ReactElement<any>).props || {};

                return React.cloneElement(child as React.ReactElement<any>, {
                    ...childProps,
                    style: {
                        position: 'absolute',
                        width: '100%',
                        height: '100%',
                        zIndex: index + 1,
                        transform: `
                            rotate(calc(${baseRotate}deg + (var(--hover-trigger) * ${hoverRotateOffset}deg)))
                            translateY(calc(${baseTranslateY}px + (var(--hover-trigger) * ${hoverYOffset}px)))
                            translateX(calc(${baseTranslateX}px + (var(--hover-trigger) * ${hoverXOffset}px)))
                        `.trim(),
                        transformOrigin: 'bottom center',
                        transition: 'transform 0.2s ease',
                        ...(childProps.style || {})
                    }
                });

            })}
        </Flex>

    }

    return (
        <Flex 
            {...rest as any}
            ref={ref}
            cols={!horizontal}
            gap={gap}
            style={{
                ...(width !== undefined ? { width } : {}),
                ...(height !== undefined ? { height } : {}),
                ..._style,
            }}
            as={`--stack --${horizontal == true ? `h` : `v`} ${className}`.trim()}>
            {children}
        </Flex>
    );

}

export default Stack