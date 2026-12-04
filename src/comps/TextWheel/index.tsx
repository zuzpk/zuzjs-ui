"use client";
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Box from '../Box';
import Span from '../Span';
import { TextWheelHandler, TextWheelProps } from './types';

/**
 * TextWheel component.
 *
 * @example
 * // Basic usage
 * ```tsx
 * <TextWheel value={1234} />
 * ```
 *
 * @example
 * // Advanced usage with additional props
 * ```tsx
 * <TextWheel value="99.95" direction="up" charDelay={(i) => i * 0.05} />
 * ```
 */
const TextWheel = forwardRef<TextWheelHandler, TextWheelProps>((props, ref) => {

    const { as, value, color, direction, charDelay, charDuration, className, ...rest } = props;
    const divRef = useRef<HTMLDivElement>(null);
    
    // Internal state to manage the displayed value
    const [ _value, _setValue ] = useState<number | string>(value ?? 0);

    // Expose methods to parent components via ref
    useImperativeHandle(ref, () => ({
      updateValue(v) {
        _setValue(v);
      },
      setValue(v) {
        _setValue(v);
        if (divRef.current) {
          const chars = String(v).split('');
          divRef.current.querySelectorAll('.--wheel-char').forEach((charElement, index) => {
            const char = chars[index];
            if (char !== undefined && charElement instanceof HTMLElement) {
              charElement.setAttribute('data-value', char);
              const track = charElement.querySelector('.--wheel-char-track');
              if (track instanceof HTMLElement) {
                track.style.setProperty('--v', char);
                void track.offsetWidth;
              }
            }
          });
        }
      }
    }), []);

    // Effect to update internal value when the prop `value` changes
    useEffect(() => {
      _setValue(value ?? 0);
    }, [value]);

    const displayValue = String(_value ?? 0);
    const decimalIndex = displayValue.indexOf('.');

    return (
      <Box
        {...rest}
        className={`--text-wheel flex aic rel ${className || ''}`.trim()} 
        aria-label={rest['aria-label'] ?? displayValue}
        as={as} 
        ref={divRef}
      >
        {displayValue.split('').map((char, index) => {
          // Render non-numeric characters directly (e.g., decimal points)
          if (isNaN(parseInt(char, 10))) {
            return <Span key={`wheel-char-symbol-${index}`} aria-hidden="true" className="--wheel-char wheel-char-symbol grid">{char}</Span>;
          }

          const isFraction = decimalIndex !== -1 && index > decimalIndex;
          const resolvedDelay = typeof charDelay === 'function' ? charDelay(index) : charDelay;
          const resolvedDuration = typeof charDuration === 'function' ? charDuration(index) : charDuration;

          // Render numeric characters with the wheel effect
          return (
            <Span 
              key={`wheel-char-${index}`} 
              aria-hidden="true"
              data-value={char} 
              className={`--wheel-char grid ${isFraction ? '--wheel-fraction' : ''}`.trim()}
            >
              <Span 
                className={`--wheel-char-track --wheel-track-${direction || `down`} grid`} 
                style={{ 
                    '--v': char,
                    ...(resolvedDelay !== undefined ? { transitionDelay: `${resolvedDelay}s` } : {}),
                    ...(resolvedDuration !== undefined ? { '--text-wheel-speed': resolvedDuration } : {}),
                } as React.CSSProperties}
              >
                {/* Initial and final values to ensure smooth loop for animation */}
                <Span>{!direction || direction === `down` ? 0 : 9}</Span>
                {(
                  !direction || direction === `down` ? 
                    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
                    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
                ).map((val, indx) => {
                  return <Span key={`${index}--${indx}`}>{val}</Span>;
                })}
                <Span>{!direction || direction === `down` ? 9 : 0}</Span>
              </Span>
            </Span>
          );
        })}
        {/* Optional overlay for gradient effect */}
        {color && <Box aria-hidden="true" className={`abs fillx`} style={{
          zIndex: 1,
          background: `linear-gradient(0deg, ${color}, transparent, transparent, transparent, ${color})`,
        }} />}
      </Box>
    );
});

TextWheel.displayName = `Zuz.TextWheel`;

export default TextWheel;