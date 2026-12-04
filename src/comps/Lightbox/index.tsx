"use client";

import { MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Carousel from "../Carousel";
import Flex from "../Flex";
import { layerManager } from "../layer_manager";
import { LightboxProps } from "./types";

const defaultRenderItem = (src: string, i: number) => (
    <img src={src} className="--lightbox-img" alt={`lightbox-${i}`} />
);

const Lightbox = ({
    images = [],
    startIndex = 0,
    isOpen = true,
    onClose,
    renderItem,
    className,
    onClick,
    ...pops
}: LightboxProps) => {
    const [open, setOpen] = useState<boolean>(isOpen);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        setOpen(isOpen);
    }, [isOpen]);

    const handleClose = useCallback(() => {
        setOpen(false);
        onClose?.();
    }, [onClose]);

    const handleCloseRef = useRef(handleClose);
    handleCloseRef.current = handleClose;

    const stableLayerCloser = useCallback(() => {
        handleCloseRef.current();
    }, []);

    const isVisible = open && Boolean(images && images.length > 0);

    useEffect(() => {
        if (!isVisible) {
            layerManager.pop(stableLayerCloser);
            return;
        }
        layerManager.push(stableLayerCloser);
        return () => layerManager.pop(stableLayerCloser);
    }, [isVisible, stableLayerCloser]);

    useEffect(() => {
        if (!isVisible || typeof document === "undefined") return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && layerManager.isTop(stableLayerCloser)) {
                handleCloseRef.current();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isVisible, stableLayerCloser]);

    if (!mounted || !isVisible || typeof document === "undefined") return null;

    const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
        onClick?.(e);
        if (e.target === e.currentTarget) {
            handleClose();
        }
    };

    const content = (
        <Flex
            role="dialog"
            aria-modal="true"
            as={`--lightbox fixed`}
            className={`--lightbox-overlay ${className ?? ""}`.trim()}
            onClick={handleOverlayClick}
            {...pops}
        >
            <button
                type="button"
                aria-label="Close"
                className="--lightbox-close"
                onClick={handleClose}
            >
                ×
            </button>

            <Carousel
                items={images}
                startIndex={startIndex}
                renderItem={renderItem ?? defaultRenderItem}
                showDots={true}
                autoPlay={false}
            />
        </Flex>
    );

    return createPortal(content, document.body);
};

Lightbox.displayName = "Zuz.Lightbox";

export default Lightbox;