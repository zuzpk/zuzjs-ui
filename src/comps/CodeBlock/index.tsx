"use client";
import { Ref, RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { useBase, useTheme } from '../../hooks';
import { BoxProps } from '../../types';
import Box from '../Box';
import { CodeBlockProps } from './types';

const CodeBlock = ({
    ref,
    ...props
} : CodeBlockProps) => {

    const themeContext = useTheme(true);
    const resolvedScheme = themeContext?.resolvedScheme;

    const { 
        code: rawCode,
        copy,
        lang = 'tsx', 
        showLines = false, 
        highlight = "",
        as, 
        fx,
        theme,
        themeDark,
        themeLight,
        ...pops 
    } = props;
    const shikiTheme = resolvedScheme === 'light'
        ? themeLight ?? theme ?? 'github-light'
        : themeDark ?? theme ?? 'github-dark';
    const innerRef = useRef<HTMLDivElement>(null);
    const [highlightedHtml, setHighlightedHtml] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);

    const asStr = Array.isArray(as) ? as.join(' ') : (as ?? '');

    const { 
        className, 
        style,
        rest
    } = useBase<`div`>({ 
        as: `rel p:20 br:8 bg:shade-1 overflow:auto font:mono ${asStr}`.trim(), 
        fx,
        ...pops
    }, innerRef as RefObject<HTMLElement | null>);

    const { ref: baseRef, ...restProps } = rest;
    const setBoxRef = useCallback((node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof baseRef === 'function') baseRef(node);
        else if (baseRef && typeof baseRef === 'object') (baseRef as { current: HTMLDivElement | null }).current = node;
    }, [baseRef]);

    useEffect(() => {

        let cancelled = false;
        const highlightCode = async () => {
            
            setIsLoading(true);
            const language = lang === 'plain' ? 'text' : lang;

            try{
                const { codeToHtml } = await import('shiki');
                if (cancelled) return;

                const html = await codeToHtml(rawCode, {
                    lang: language as any,
                    theme: shikiTheme,
                    transformers: [
                        {
                            code(node) {
                                // Ensure code has proper styling
                                node.properties = node.properties || {};
                                node.properties.class = 'shiki-code';
                            },
                        }
                    ]
                });

                if (!cancelled) {
                    setHighlightedHtml(html);
                }

            }
            catch(error) {
                if (!cancelled) {
                    const escaped = rawCode
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")
                        .split('\n')
                        .map((line, i) => {
                            const lineNum = i + 1;
                            const lineClass = [
                                '--code-line',
                                showLines ? '--with-ln' : ''
                            ].filter(Boolean).join(' ');
                            const lineNumSpan = showLines 
                                ? `<span class="--line-number">${lineNum}</span>` 
                                : '';
                            return `<div class="${lineClass}" data-line="${lineNum}">${lineNumSpan}<span class="--line-content">${line || ' '}</span></div>`;
                        })
                        .join('');
                    setHighlightedHtml(`<pre class="shiki"><code>${escaped}</code></pre>`);
                }
            }
            finally {
                if (!cancelled) setIsLoading(false);
            }

        }

        highlightCode();
        return () => { cancelled = true; };

    }, [rawCode, lang, showLines, shikiTheme])

    return <Box
        ref={setBoxRef}
        as={`--code-block rel ${className}`.trim()} 
        style={style}
        {...(restProps as BoxProps)}>
            <div 
                ref={ref as any}
                className={`--shiki-pre --lang-${lang}`}
                dangerouslySetInnerHTML={{ 
                    __html: highlightedHtml
                        || (isLoading ? '<div class="--loading">Loading...</div>' : '<pre><code></code></pre>')
                }} 
            />
    </Box>
}

export default CodeBlock