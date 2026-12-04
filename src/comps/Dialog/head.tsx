"use client"
import React, { ReactNode } from 'react';
import { ValueOf, Variant } from '../../types';
import Button from '../Button';
import Flex from '../Flex';
import SVGIcons from '../svgicons';
import Text from '../Text';

const DialogHead : React.FC<{
    title?: string | ReactNode,
    titleId?: string,
    description?: string | ReactNode,
    titlePosition?: `left` | `center` | `right`,
    onClose: () => void,
    variant?: ValueOf<typeof Variant>
}> = ({
    title = `Alert`,
    titleId,
    description,
    titlePosition = `center`,
    onClose
}) => {
    return <Flex as={`--head rel`}>
        <Flex cols 
            as={[
                `--${title ? `title` : `dot`} rel`,
                `--position-${titlePosition}`
            ]}>
            <Text id={titleId} as={`--dialog-title`}>{title}</Text>
            {description && <Text as={`--dialog-description`}>{description}</Text>}
        </Flex>
        <Button 
            type="button"
            aria-label="Close"
            onClick={() => onClose()}
            className={`--closer abs ${titlePosition == `center` ? `center-v` : ``}`}>
                {SVGIcons.close}
            </Button>
    </Flex>
}

export default DialogHead;