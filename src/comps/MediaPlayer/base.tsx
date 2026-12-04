"use client";
import { useMediaPlayer } from "@zuzjs/hooks";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { useBase } from "../../hooks";
import Box from "../Box";
import SVGIcons from "../svgicons";
import { MediaPlayerContextType, MediaPlayerProps } from "./types";

const MediaPlayerContext = createContext<MediaPlayerContextType | null>(null);

export const useMediaPlayerContext = () => {
    const context = useContext(MediaPlayerContext);
    if (!context) throw new Error("MediaPlayer sub-components must be used within <MediaPlayer />");
    return context;
};

const MediaPlayerBase = ({
    ref,
    icons: customIcons,
    children,
    ...props
} : MediaPlayerProps ) => {

    const { 
        playlist = [], 
        mode = 'audio', 
        autoPlay = false,
        defaultArtist = `Artist`,
        defaultTitle = `No Track`,
        defaultCover,
        onTrackChange, 
        ...pops 
    } = props;

    const { className, style, rest } = useBase(pops);
    const player = useMediaPlayer(playlist, playlist[0] ?? undefined);

    const onTrackChangeRef = useRef(onTrackChange);
    onTrackChangeRef.current = onTrackChange;
    const prevItemRef = useRef(player.state.currentItem);

    useEffect(() => {
        const current = player.state.currentItem;
        if (current && current !== prevItemRef.current) {
            prevItemRef.current = current;
            onTrackChangeRef.current?.(current);
        }
    }, [player.state.currentItem]);

    useEffect(() => {
        if (autoPlay && player.state.currentItem) {
            const el = player.mediaRef.current;
            if (el && el.paused) {
                el.play?.()?.catch?.(() => {});
            }
        }
    }, [autoPlay, player.state.currentItem, player.mediaRef]);

    // Merge custom icons with defaults so we always have something to render
    const icons = useMemo(() => ({
        play: SVGIcons.play,
        pause: SVGIcons.pause,
        prev: SVGIcons.prev,
        next: SVGIcons.next,
        volumeHigh: SVGIcons.volumeHigh,
        volumeMute: SVGIcons.volumeMute,
        ...customIcons
    }), [customIcons]);

    // Provide both the player logic AND the icons to the context
    const value = useMemo(() => ({
        ...player,
        mode,
        autoPlay,
        defaultArtist,
        defaultTitle,
        defaultCover,
        icons
    }), [player, mode, autoPlay, defaultArtist, defaultTitle, defaultCover, icons]);


    return <MediaPlayerContext.Provider value={value}>
        <Box {...rest as any} ref={ref as any} className={`--zuz-media-player ${className}`.trim()} style={style}>
            {children}
        </Box>
    </MediaPlayerContext.Provider>

}

export default MediaPlayerBase