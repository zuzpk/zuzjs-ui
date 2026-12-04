import { useEffect, useLayoutEffect } from "react";

/**
 * SSR-safe `useLayoutEffect` that falls back to `useEffect` on the server
 * to avoid React hydration/SSR warnings.
 */
const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default useIsomorphicLayoutEffect;
