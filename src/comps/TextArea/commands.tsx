"use client";
import { FC } from "react";
import Box from "../Box";
import { Command } from "@zuzjs/hooks";
import Button from "../Button";
import Icon from "../Icon";
import Text from "../Text";
import { TRANSITIONS } from "../../types";

const CommandItem : FC<{
    meta: Command,
    onSelect: (value: string) => void
}> = ({ meta, onSelect }) => {
    return <Button 
        type="button"
        onClick={() => {
            if (typeof meta.action === "function") {
                meta.action({ onSelect });
            }
            onSelect(meta.value ?? meta.label);
        }}
        as={`flex aic --command-item`}>
        {meta.icon && <Icon name={meta.icon} as={`--command-icon`} />}
        <Text>{meta.label}</Text>
    </Button>
}

const CommandBox : FC<{
    position: { top: number, left: number },
    commands: Command[],
    visible: boolean,
    onSelect: (value: string) => void
}> = ({ position, onSelect, commands, visible }) => {

    return <Box 
        aria-hidden={!visible}
        fx={{
            transition: TRANSITIONS.SlideInBottom,
            duration: 0.1,
            when: visible
        }}
        className={`--command-box abs grid`} 
        style={{
            ...position
        }}>
        {commands.map((c, index) => (
            <CommandItem
                key={`cmd-${index}-${c.label.replace(/\s+/g, '-')}`}
                meta={c}
                onSelect={onSelect}
            />
        ))}
    </Box>

}

export default CommandBox