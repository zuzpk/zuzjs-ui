"use client";
import { useRef } from "react"
import Box from "../Box"
import Button from "../Button"
import { ButtonHandler } from "../Button/types"
import Icon from "../Icon"
import { Segment, SegmentItemProps } from "./types"


const SegmentItem = ({ onSelect, meta, selected, disabled = false } : SegmentItemProps) => {

    const ref = useRef<ButtonHandler | null>(null)
    const { index, icon, label } = meta as Segment
    const hasLabel = label !== undefined && label !== null && (typeof label !== "string" || label.trim() !== "")

    return <Button
        type="button"
        role="tab"
        aria-selected={selected}
        tabIndex={selected ? 0 : -1}
        disabled={disabled}
        onClick={() => {
            const rect = ref.current?.getBoundingClientRect()
            onSelect(index!, rect?.width ?? 0, rect?.x ?? 0, meta, false)
        }}
        ref={ref}
        className={`--segment-item flex aic rel ${selected ? `--segment-active` : ``}`.trim()}>
        {icon ? 
            `string` == typeof icon ? <Icon name={icon} as={`--segment-icon`} /> : <Box as={`--segment-icon flex aic jcc`}>{icon}</Box>
            : null} 
        {hasLabel && <Box className={`--segment-label`}>{label}</Box>}
    </Button>

}

SegmentItem.displayName = `SelectTabItem`

export default SegmentItem