import { useCallback, useEffect, useRef } from "react";
import { POSITION, ValueOf } from "../types";

interface PositionOptions {
  offset?: number;
  direction?: ValueOf<typeof POSITION>;
  container?: HTMLElement | null;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export const usePosition = (
  ref: React.RefObject<HTMLElement | null>,
  options: PositionOptions = {}
) => {
  const {
    offset = 8,
    direction = 'bottom',
    container = null,
    triggerRef = null,
  } = options;

  const appliedPositionRef = useRef<'absolute' | 'fixed' | null>(null);

  const calculate = useCallback(() => {
    if (typeof window === 'undefined') return;

    const el = ref.current;
    if (!el) return;

    const trigger = triggerRef?.current || el.parentElement;
    if (!trigger) {
      console.warn("usePosition: No trigger element found. Positioning may not work.");
      return;
    }

    const rect = el.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();

    let parentRect: { top: number; left: number; right: number; bottom: number; width: number; height: number };
    let targetPosition: 'absolute' | 'fixed';

    if (container) {
      parentRect = container.getBoundingClientRect();
      targetPosition = 'absolute';
    } else {
      const computedElStyle = window.getComputedStyle(el);
      targetPosition = computedElStyle.position === 'fixed' ? 'fixed' : 'absolute';
      parentRect = {
        top: 0,
        left: 0,
        right: window.innerWidth,
        bottom: window.innerHeight,
        width: window.innerWidth,
        height: window.innerHeight,
      };
    }

    if (el.style.position !== targetPosition) {
      el.style.position = targetPosition;
    }
    appliedPositionRef.current = targetPosition;

    let viewportTop = 0;
    let viewportLeft = 0;

    switch (direction) {
      case 'top':
        viewportTop = triggerRect.top - rect.height - offset;
        viewportLeft = triggerRect.left;
        if (viewportTop < parentRect.top && triggerRect.bottom + rect.height + offset <= parentRect.bottom) {
          viewportTop = triggerRect.bottom + offset;
        }
        break;

      case 'bottom':
        viewportTop = triggerRect.bottom + offset;
        viewportLeft = triggerRect.left;
        if (viewportTop + rect.height > parentRect.bottom && triggerRect.top - rect.height - offset >= parentRect.top) {
          viewportTop = triggerRect.top - rect.height - offset;
        }
        break;

      case 'left':
        viewportTop = triggerRect.top;
        viewportLeft = triggerRect.left - rect.width - offset;
        if (viewportLeft < parentRect.left && triggerRect.right + rect.width + offset <= parentRect.right) {
          viewportLeft = triggerRect.right + offset;
        }
        break;

      case 'right':
        viewportTop = triggerRect.top;
        viewportLeft = triggerRect.right + offset;
        if (viewportLeft + rect.width > parentRect.right && triggerRect.left - rect.width - offset >= parentRect.left) {
          viewportLeft = triggerRect.left - rect.width - offset;
        }
        break;

      default:
        viewportTop = triggerRect.bottom + offset;
        viewportLeft = triggerRect.left;
        break;
    }

    viewportTop = Math.max(parentRect.top, Math.min(viewportTop, parentRect.bottom - rect.height));
    viewportLeft = Math.max(parentRect.left, Math.min(viewportLeft, parentRect.right - rect.width));

    if (appliedPositionRef.current === 'fixed') {
      el.style.top = `${viewportTop}px`;
      el.style.left = `${viewportLeft}px`;
    } else {
      const offsetParent = el.offsetParent as HTMLElement | null;
      if (offsetParent && offsetParent !== document.body && offsetParent !== document.documentElement) {
        // Both viewportTop and offsetParentRect.top are viewport-relative; no window.scrollY needed
        const offsetParentRect = offsetParent.getBoundingClientRect();
        const finalTop = viewportTop - offsetParentRect.top + offsetParent.scrollTop;
        const finalLeft = viewportLeft - offsetParentRect.left + offsetParent.scrollLeft;
        el.style.top = `${finalTop}px`;
        el.style.left = `${finalLeft}px`;
      } else {
        const finalTop = viewportTop + window.scrollY;
        const finalLeft = viewportLeft + window.scrollX;
        el.style.top = `${finalTop}px`;
        el.style.left = `${finalLeft}px`;
      }
    }
  }, [ref, triggerRef, offset, direction, container]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = ref.current;
    if (!el) return;

    const trigger = triggerRef?.current || el.parentElement;
    if (!trigger) {
      console.warn("usePosition: No trigger element found. Positioning may not work.");
      return;
    }

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(calculate) : null;
    observer?.observe(el);
    observer?.observe(trigger);

    calculate();

    window.addEventListener('resize', calculate);
    window.addEventListener('scroll', calculate, true);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', calculate);
      window.removeEventListener('scroll', calculate, true);
    };
  }, [ref, triggerRef, calculate]);

  return {
    position: appliedPositionRef.current,
    /** @deprecated Typo alias kept for backward compatibility; use `position`. */
    postion: appliedPositionRef.current,
    reposition: calculate,
  };
};

export default usePosition;
