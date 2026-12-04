"use client";
import { useIntersectionObserver, useScrollPhysics } from '@zuzjs/hooks';
import { CSSProperties, HTMLAttributes, MouseEvent, useCallback, useMemo, useRef, useState } from 'react';
import { useBase, useIsomorphicLayoutEffect } from '../../hooks';
import Span from '../Span';
import { TextProps } from './types';
import { useScrollView } from '../ScrollView/context';

const sanitizeHtml = (raw: string) =>
    raw
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

/**
 * Text component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <Text>Paragraph text</Text>
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <Text size="lg" weight="bold" align="center" color="primary">Emphasized text</Text>
 * ```
 * @param size - Component size
 * @param weight - weight prop
 * @param align - Alignment direction
 * @param color - color prop
 */
const Text = ({
    ref,
    scrollPhysics,
    scrollContainer,
    ...props
} : TextProps) => {

    const { 
        kind = 'p', 
        html, children, lines, 
        tfx, 
        delay = 0,
        duration = 0.5, 
        stagger = 0.05, 
        repeat = true, 
        reveal = false, 
        hover = false,
        ...pops } = props

    const {
        style,
        className,
        rest
    } = useBase(pops)

    const {
        onMouseEnter: restOnMouseEnter,
        onMouseLeave: restOnMouseLeave,
        ...restAttrs
    } = rest as HTMLAttributes<HTMLHeadingElement>;

    const innerRef = useRef<HTMLHeadingElement>(null);
    const [isHovered, setIsHovered] = useState(false);

    const mergedRef = useCallback((node: HTMLHeadingElement | null) => {
        innerRef.current = node;
        if (!ref) return;
        if (typeof ref === 'function') ref(node as any);
        else (ref as any).current = node;
    }, [ref]);

    // Use provided scrollContainer, or get from ScrollView context
    const scrollViewContainer = useScrollView()
    const effectiveScrollContainer = scrollContainer || scrollViewContainer

    // Apply scroll physics
    useScrollPhysics(innerRef as any, scrollPhysics, effectiveScrollContainer as any)

    const shouldObserve = Boolean(tfx && reveal);
    const observerRefs = useMemo(() => (shouldObserve ? [innerRef] : []), [shouldObserve]);
    const observerOptions = useMemo(() => ({ threshold: [0.1] }), []);
    const [ratio = 0] = useIntersectionObserver(observerRefs, observerOptions);

    const targetOpacity = useMemo(() => {
        if (style?.opacity !== undefined) return style.opacity;
        if (typeof props.as === 'string') {
            const match = props.as.match(/opacity:([\d.]+)/);
            if (match) return match[1];
        }
        return 1;
    }, [props.as, style?.opacity]);

    // Determine if the animation should be running
    const shouldAnimate = useMemo(() => {
        if (!tfx) return false;
        if (hover) return isHovered;
        if (reveal) return ratio >= 0.1;
        return true; // Default to always animate if fx is present and no triggers set
    }, [tfx, hover, isHovered, reveal, ratio]);

    const Tag = kind as `h1` | `h2` | `h3` | `h4` | `h5` | `h6` | `p`

    const textContent = useMemo(() => {
        if (typeof children === 'string') return children;
        if (Array.isArray(children) && children.length === 1 && typeof children[0] === 'string') return children[0];
        return null;
    }, [children]);

    // Detect gradient-clip text so char spans can be positioned into one continuous gradient
    const hasTextClip = useMemo(() => {
        const asStr = Array.isArray(props.as) ? props.as.join(' ') : (props.as || '');
        return typeof asStr === 'string' && asStr.includes('text-clip');
    }, [props.as]);

    // Measure after layout settles and keep spans synced if fonts or wrapping change.
    useIsomorphicLayoutEffect(() => {
        if (!hasTextClip || !innerRef.current || textContent === null) return;
        if (typeof window === 'undefined') return;

        const parent = innerRef.current;
        let rafId = 0;
        let rafId2 = 0;
        let cancelled = false;

        const syncGradient = () => {
            if (cancelled) return;
            const parentRect = parent.getBoundingClientRect();
            const bgImage = getComputedStyle(parent).backgroundImage;
            const parentWidth = parentRect.width;
            const chars = parent.querySelectorAll<HTMLSpanElement>('.--fx-char');

            chars.forEach(el => {
                const charRect = el.getBoundingClientRect();
                const offsetX = charRect.left - parentRect.left;
                el.style.backgroundImage = bgImage;
                el.style.backgroundRepeat = 'no-repeat';
                el.style.backgroundSize = `${parentWidth}px 100%`;
                el.style.backgroundPosition = `-${offsetX}px 0`;
                el.style.backgroundClip = 'text';
                (el.style as any).webkitBackgroundClip = 'text';
                el.style.color = 'transparent';
            });
        };

        const scheduleSync = () => {
            if (cancelled) return;
            cancelAnimationFrame(rafId);
            cancelAnimationFrame(rafId2);
            rafId = requestAnimationFrame(() => {
                rafId2 = requestAnimationFrame(syncGradient);
            });
        };

        scheduleSync();

        const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null;
        resizeObserver?.observe(parent);

        if (typeof document !== 'undefined' && 'fonts' in document) {
            (document as Document & { fonts?: FontFaceSet }).fonts?.ready.then(() => {
                if (!cancelled) scheduleSync();
            });
        }

        window.addEventListener('resize', scheduleSync);

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            cancelAnimationFrame(rafId2);
            resizeObserver?.disconnect();
            window.removeEventListener('resize', scheduleSync);
        };
    }, [hasTextClip, textContent, tfx, shouldAnimate]);

    const content = useMemo(() => {
        if (html !== undefined && html !== null) {
            if (typeof html === 'string') {
                return <Span dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
            }
            return <Span>{html}</Span>;
        }
        
        if (tfx && textContent !== null) {
            return textContent.split('').map((char, i) => {
                const isSpace = char === ' ';
                const isEntrance = ['typewriter', 'reveal', 'fog', 'slide', 'pop'].includes(tfx);
                const finalIteration = isEntrance ? '1' : (repeat ? 'infinite' : '1');

                return (
                    <Span 
                        key={i} 
                        aria-hidden="true"
                        data-char={char} // Essential for Glitch
                        className={`--fx-char -fx ${shouldAnimate ? `--fx-${tfx}` : ''}`}
                        style={{ 
                            '--delay': `${delay + i * stagger}s`,
                            '--duration': `${duration}s`,
                            '--iteration': finalIteration,
                            '--target-opacity': targetOpacity, 
                            display: isSpace ? 'inline' : 'inline-block',
                            whiteSpace: 'pre',
                            opacity: !shouldAnimate && tfx === 'typewriter' ? 0 : undefined,
                        } as CSSProperties}
                    >
                        {char}
                    </Span>
                );
            });
        }

        return children;
    }, [children, html, tfx, textContent, shouldAnimate, delay, stagger, duration, repeat, targetOpacity]);

    const hasLineClamp = lines !== undefined && lines > 0;

    const handleMouseEnter = (e: MouseEvent<HTMLHeadingElement>) => {
        if (hover) setIsHovered(true);
        restOnMouseEnter?.(e);
    };

    const handleMouseLeave = (e: MouseEvent<HTMLHeadingElement>) => {
        if (hover) setIsHovered(false);
        restOnMouseLeave?.(e);
    };

    const computedStyle: CSSProperties | undefined = useMemo(() => {
        const lineStyle = hasLineClamp ? ({ '--line-count': lines } as CSSProperties) : undefined;
        if (!tfx) {
            return lineStyle ? { ...style, ...lineStyle } : style;
        }
        return {
            ...style,
            ...lineStyle,
            display: style?.display ?? 'flex',
            flexWrap: style?.flexWrap ?? 'wrap',
            opacity: reveal && !shouldAnimate ? 0 : style?.opacity,
            transition: style?.transition ?? 'opacity 0.4s ease',
        };
    }, [style, tfx, reveal, shouldAnimate, hasLineClamp, lines]);

    return <Tag
        ref={mergedRef}
        aria-label={restAttrs['aria-label'] ?? (tfx && textContent !== null ? textContent : undefined)}
        {...restAttrs}
        onMouseEnter={hover || restOnMouseEnter ? handleMouseEnter : undefined}
        onMouseLeave={hover || restOnMouseLeave ? handleMouseLeave : undefined}
        style={computedStyle}
        className={`${className} ${hasLineClamp ? '--line-clamp' : ''} ${tfx ? '--text-fx -fx' : ''}`.trim()}>
        {content}
    </Tag>

}

Text.displayName = `Zuz.Text`

export default Text

export const P = (props: Omit<TextProps, 'kind'>) => <Text kind={`p`} {...props} />