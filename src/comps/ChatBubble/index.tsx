"use client";
import { timeSince } from "@zuzjs/core";
import React, { memo, Ref, useId, useMemo } from "react";
import { useBase } from "../../hooks";
import { BoxProps } from "../../types";
import Avatar from "../Avatar";
import Box from "../Box";
import Flex from "../Flex";
import Span from "../Span";
import SVGIcons from "../svgicons";
import Text from "../Text";
import { BubbleAttachment, BubbleAttachmentType, BubbleProps, BubbleStatus } from "./types";

const TAttachment : React.FC<BubbleAttachment> = ({
    type, content, name, url, size, preview
}) => {

    if ( type === BubbleAttachmentType.ReactNode ){
        return <>{content}</>
    }

    if ( type === BubbleAttachmentType.Image ){
        const src = url || preview;
        if (!src) return null;
        return <Box className="--bubble-attachment --att-image">
            <img src={src} alt={name || ""} />
            {(name || size) && <Flex aic className="--att-meta">
                {name && <Text>{name}</Text>}
                {size && <Span>{size}</Span>}
            </Flex>}
        </Box>
    }

    if ( type === BubbleAttachmentType.Video && url ){
        return <Box className="--bubble-attachment">
            <video src={url} controls style={{ maxWidth: '100%' }} />
        </Box>
    }

    if ( type === BubbleAttachmentType.Audio && url ){
        return <Box className="--bubble-attachment">
            <audio src={url} controls />
        </Box>
    }

    if ( type === BubbleAttachmentType.Text ){
        return <Box className="--bubble-attachment">
            <Text>{name}</Text>
        </Box>
    }

    if ( type === BubbleAttachmentType.Link && url ){
        return <a className="--bubble-attachment" href={url} target="_blank" rel="noopener noreferrer">
            <Text>{name || url}</Text>
        </a>
    }

    if ( url || name ){
        return <a className="--bubble-attachment" href={url || undefined} target="_blank" rel="noopener noreferrer" download={name}>
            <Flex aic gap={8}>
                <Text>{name || url}</Text>
                {size && <Span>{size}</Span>}
            </Flex>
        </a>
    }

    return null;
}

const Bubble = memo(({
    ref,
    ...props 
} : BubbleProps & {
    ref?: Ref<HTMLDivElement>;
}) => {

    const { 
        sender,
        text,
        media, 
        side = "me",
        stylePreset = "default",
        status = BubbleStatus.Sent,
        timeStamp,
        arrow = true,
        attachments,
        autoFetchLinkPreview = false,
        linkPreviewFetcher,
        replyTo,
        reactions,
        forwarded,
        hideAvatar = false,
        hideName = false,
        avatarType,
        ...pops 
    } = props;

    const {
        className,
        style,
        rest
    } = useBase(pops);

    const _id = useId()
    const _attachments = useMemo(() => attachments ?? [], [attachments])

    const attachment = useMemo(() => {
        if ( media || _attachments.length ){
            return <Flex as={`--bubble-attachments`}>
                { _attachments.map((a, i) => <TAttachment 
                    {...a}
                    key={`attachment-${a.id ?? i}-${_id}`} />)}
            </Flex>
        }
        return null
    }, [media, _attachments, _id])

    return <Flex
        gap={8}
        as={`--bubble-wrapper --bw-${side}`.trim()}
        ref={ref}>

        { sender && !hideAvatar && <Avatar 
            type={avatarType}
            alt={sender.name} 
            src={sender.picture}
            style={ sender.color ? { backgroundColor: sender.color } : undefined }
        /> }
        
        <Flex
            cols
            className={[
                `--bubble --bubble-enter rel`, 
                media || (attachments && attachments.length > 0) ? `--with-media` : ``, 
                `--bma-${media ? media?.type : `text`}`,
                `--bubble-${side}`, 
                `--bubble-style-${stylePreset}`, 
                arrow ? `` : `--bubble-grouped`,
                arrow === true ? `--b-arrow` : ``, 
                className
            ].filter(Boolean).join(" ").trim()}
            style={{
                ...style,
                contain: "layout style",
            }}
            {...rest as BoxProps}>
            
            {/* Name */}
            { sender && !hideName && <Text className={`--bubble-name`}>{sender.name}</Text> }

            {/* Text Message */}
            { text && <Text className={`--bubble-text`}>{text}</Text> }

            {attachment}

            {/* Bubble Stats */}
            <Flex aie jce as={`--bubble-stats`}>
                {timeStamp !== undefined && <Text className={`--bubble-stamp tar`}>{timeSince(timeStamp)}</Text>}
                {side === "me" && <Span className={`--bubble-status --bs-${status}`}>
                    {status === BubbleStatus.Sending ? SVGIcons.pending
                        : status === BubbleStatus.Sent ? SVGIcons.done 
                        : status === BubbleStatus.Delivered ? SVGIcons.doneAll 
                        : SVGIcons.doneAll}
                </Span> }
            </Flex>

        </Flex>

    </Flex>
})

Bubble.displayName = `Zuz.Bubble`;

export default Bubble