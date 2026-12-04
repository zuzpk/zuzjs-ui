"use client";
import { CropShape, useImageCropper } from "@zuzjs/hooks";
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import useBase from "../../hooks/useBase";
import { BoxProps } from "../../types";
import Box from "../Box";
import Slider from "../Slider";
import { CropHandler, CropperProps } from "./types";

/**
 * Cropper component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Cropper src="https://example.com/image.jpg" onCrop={(data) => console.log(data)} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Cropper src="https://example.com/image.jpg" aspectRatio={16/9} onCrop={(data) => console.log(data)} guides />
 * ```
 * @param src - Source URL
 * @param aspectRatio - aspectRatio prop
 * @param onCrop - Callback function triggered on crop action
 * @param guides - guides prop
 */
const Cropper = forwardRef<CropHandler, CropperProps>((props, ref) => {

    const { src, shape, size, value, ...pops } = props
    const {
        style,
        className,
        rest
    } = useBase<"div">(pops)

    const [currentScale, setCurrentScale] = useState<number>(value || 1);
    
    const {
        canvasRef,
        crop,
        setScale,
        handleMouseDown,
        handleMouseUp,
        handleMouseMove
    } = useImageCropper(
        src, 
        size || 200,
        shape || CropShape.Circle,
        value || 1
    );

    const updateScale = useCallback((nextScale: number) => {
        setCurrentScale(nextScale);
        setScale(nextScale);
    }, [setScale]);

    useEffect(() => {
        if (value !== undefined) {
            setCurrentScale(value);
            setScale(value);
        }
    }, [value, setScale]);

    useImperativeHandle(ref, () => ({
        getCropped(){
            return crop() ?? ""
        },
        setScale(scale){
            updateScale(scale)
        }
    }), [crop, updateScale]);

    const lastTouchRef = useRef<{ x: number; y: number } | null>(null);

    const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
        const touch = e.touches[0];
        if (!touch) return;
        lastTouchRef.current = { x: touch.clientX, y: touch.clientY };
        handleMouseDown();
    }, [handleMouseDown]);

    const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
        const touch = e.touches[0];
        if (!touch) return;
        const prev = lastTouchRef.current;
        const movementX = prev ? touch.clientX - prev.x : 0;
        const movementY = prev ? touch.clientY - prev.y : 0;
        lastTouchRef.current = { x: touch.clientX, y: touch.clientY };
        handleMouseMove({ movementX, movementY } as React.MouseEvent<HTMLCanvasElement>);
    }, [handleMouseMove]);

    const handleTouchEnd = useCallback(() => {
        lastTouchRef.current = null;
        handleMouseUp();
    }, [handleMouseUp]);

    return <Box 
        as={`--cropper --${shape || CropShape.Circle} ${className}`.trim()}
        style={style}
        {...rest as BoxProps}>
        <canvas
            ref={canvasRef}
            width={size || 200}
            height={size || 200}
            style={{ touchAction: "none" }}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onMouseMove={handleMouseMove}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd} />
        <Box as={`--cropper-slider`}>
            <Slider
                onChange={num => updateScale(num as number)}
                min={1} 
                max={3} 
                step={0.01} 
                value={currentScale} />
        </Box>
    </Box>
    
})

Cropper.displayName = `Zuz.Cropper`

export default Cropper