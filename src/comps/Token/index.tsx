"use client";
import { CSSProperties, KeyboardEvent } from "react";
import { Variant } from "../../types";
import Button from "../Button";
import Flex from "../Flex";
import Icon from "../Icon";
import SVGIcons from "../svgicons";
import Text from "../Text";
import { TokenProps } from "./types";

const Token = (props : TokenProps) => {

    const {
        id, label, icon, color, 
        removable = true, render, subLabel,
        onRemove, onClick,
        ref, variant
    } = props;

    const handleContentKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (!onClick) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick(props);
        }
    };

    return <Flex
        id={id}
        aic
        gap={4}
        style={color ? ({ "--token": color } as CSSProperties) : undefined}
        as={`--token --no-shrink --${variant ?? Variant.Small}`}
        ref={ref}>
        { render ? render(props) :
            <Flex
                aic
                gap={4}
                role={onClick ? "button" : undefined}
                tabIndex={onClick ? 0 : undefined}
                onClick={onClick ? () => onClick(props) : undefined}
                onKeyDown={onClick ? handleContentKeyDown : undefined}
                as={`--token-content`}>
                { icon && <Icon name={icon} /> }
                <Flex cols as={`--token-value`}>
                    <Text kind="p" as={`--value`}>{label}</Text>
                    { subLabel && <Text kind="p" as={`--sub-value`}>{subLabel}</Text> }
                </Flex>
            </Flex> }
        {removable && <Button 
            type="button"
            aria-label={`Remove ${label}`}
            as={`--remove-btn`} 
            variant={variant ?? Variant.Small}
            kind={`ghost`}
            onClick={(e) => {
                e.stopPropagation();
                onRemove?.(props);
            }}>
                {SVGIcons.close}
            </Button>}
    </Flex>;

};

Token.displayName = `Zuz.Token`;

export default Token;