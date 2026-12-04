"use client";

import { forwardRef, MutableRefObject, Ref, RefObject, useCallback, useRef } from 'react';
import { ScrollPhysicsOptions, useScrollPhysics } from '@zuzjs/hooks';
import { useBase } from '../../hooks';
import { Props } from '../../types';
import { useScrollView } from '../ScrollView/context';

export type ImageProps = Props<`img`> & {
    /** Scroll physics configuration for applying transform effects based on scroll position */
    scrollPhysics?: ScrollPhysicsOptions;
    /** Reference to a custom scroll container (e.g., ScrollView) */
    scrollContainer?: Ref<HTMLElement>;
}

/**
 * Image component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Image src="https://example.com/image.jpg" alt="Description" />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Image src="https://example.com/image.jpg" alt="Product" width="300px" height="auto" objectFit="cover" />
 * ```
 * 
 * @example
 * // With scroll physics for parallax effect
 * ```tsx
 * <Image 
 *   src="https://example.com/image.jpg" 
 *   alt="Parallax" 
 *   scrollPhysics={{ y: 1, yMultiplier: 0.3 }}
 * />
 * ```
 * @param src - Source URL
 * @param alt - Alt text
 * @param width - width prop
 * @param height - height prop
 * @param objectFit - objectFit prop
 * @param scrollPhysics - Scroll physics configuration
 * @param scrollContainer - Custom scroll container reference
 */
const Image = forwardRef<HTMLImageElement, ImageProps>((props, ref) => {

    const innerRef = useRef<HTMLImageElement>(null)
    
    const { scrollPhysics, scrollContainer, ...restProps } = props
    
    // Use provided scrollContainer, or get from ScrollView context
    const scrollViewContainer = useScrollView()
    const effectiveScrollContainer = scrollContainer || scrollViewContainer

    const {
        style,
        className,
        rest
    } = useBase<"img">(restProps, innerRef as any)
    
    // Apply scroll physics
    useScrollPhysics(innerRef as RefObject<HTMLElement>, scrollPhysics, effectiveScrollContainer as RefObject<HTMLElement>)

    const { ref: restRef, ...imgRest } = rest as typeof rest & { ref?: Ref<HTMLImageElement> };

    const mergedRef = useCallback((node: HTMLImageElement | null) => {
        innerRef.current = node;
        if (typeof ref === "function") {
            ref(node);
        } else if (ref) {
            (ref as MutableRefObject<HTMLImageElement | null>).current = node;
        }
        if (typeof restRef === "function") {
            restRef(node);
        } else if (restRef) {
            (restRef as MutableRefObject<HTMLImageElement | null>).current = node;
        }
    }, [ref, restRef]);
    
    if ( !imgRest.src || imgRest.src == `` ) return null

    return <img 
        {...imgRest}
        ref={mergedRef}
        style={style}
        className={`${className} flex`.trim()} />

})

Image.displayName = `Zuz.Image`

export default Image