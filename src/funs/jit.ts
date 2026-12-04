import styleGenerator from "../builder/style-generator";

const JIT_STATE_KEY = Symbol.for("zuz.jit.engine.v1");
const DEFAULT_STYLE_ID = "zuz-jit-styles";
const MAX_TOKEN_CACHE_SIZE = 10000;

export interface ZuzJITConfig {
    /** Enable runtime & SSR JIT CSS generation for dynamic `as` tokens not present in `zuzMap`. Default: `true`. */
    enabled?: boolean;
    /** DOM `<style>` element id used for client injection and SSR hydration. Default: `"zuz-jit-styles"`. */
    styleId?: string;
}

interface ZuzJITState {
    enabled: boolean;
    styleId: string;
    tokenCache: Map<string, string>;
    injectedHashes: Set<string>;
    ssrRules: Map<string, string>;
    hydratedFromDom: boolean;
}

const getState = (): ZuzJITState => {
    const g = globalThis as Record<symbol, ZuzJITState | undefined>;
    if (!g[JIT_STATE_KEY]) {
        g[JIT_STATE_KEY] = {
            enabled: true,
            styleId: DEFAULT_STYLE_ID,
            tokenCache: new Map(),
            injectedHashes: new Set(),
            ssrRules: new Map(),
            hydratedFromDom: false,
        };
    }
    return g[JIT_STATE_KEY]!;
};

const ensureClientStyleElement = (state: ZuzJITState): HTMLStyleElement | null => {
    if (typeof document === "undefined") return null;

    let styleEl = document.getElementById(state.styleId) as HTMLStyleElement | null;

    if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = state.styleId;
        styleEl.setAttribute("data-zuz-jit", "true");
        (document.head || document.documentElement).appendChild(styleEl);
    }

    if (!state.hydratedFromDom) {
        state.hydratedFromDom = true;
        // Scan SSR-rendered rules so we do not duplicate them on client hydration
        const existingText = styleEl.textContent || "";
        if (existingText) {
            const hashMatches = existingText.match(/\.z[a-z][a-z0-9]{5,}\b/g);
            if (hashMatches) {
                for (const m of hashMatches) {
                    state.injectedHashes.add(m.slice(1));
                }
            }
        }
    }

    return styleEl;
};

const injectRule = (state: ZuzJITState, hash: string, css: string) => {
    if (typeof document === "undefined") {
        // SSR path: collect rules deterministically for server HTML emission
        if (!state.ssrRules.has(hash)) {
            state.ssrRules.set(hash, css);
        }
        return;
    }

    if (state.injectedHashes.has(hash)) return;

    const styleEl = ensureClientStyleElement(state);
    if (!styleEl) return;

    state.injectedHashes.add(hash);

    try {
        const sheet = styleEl.sheet;
        if (sheet) {
            sheet.insertRule(css, sheet.cssRules.length);
            return;
        }
    } catch {
        // Fall through to textContent append (e.g., newer CSS selectors or nested @media)
    }

    styleEl.appendChild(document.createTextNode(`${css}\n`));
};

/**
 * Configure the Zuz JIT runtime/SSR CSS engine.
 */
export const configureZuzJIT = (options: ZuzJITConfig): void => {
    const state = getState();
    if (typeof options.enabled === "boolean") {
        state.enabled = options.enabled;
    }
    if (typeof options.styleId === "string" && options.styleId.trim()) {
        state.styleId = options.styleId.trim();
        state.hydratedFromDom = false;
    }
};

export const isZuzJITEnabled = (): boolean => getState().enabled;

/**
 * Resolves a dynamic utility token (e.g. `w:240`, `bg:#ff00aa`, `&hover(c:white)`, `@md(p:20)`)
 * into deterministic atomic class names and injects the corresponding CSS rules on client or collects them on SSR.
 * Custom class names (e.g. `--card`, `my-class`) are passed through untouched without emitting CSS.
 */
export const resolveDynamicToken = (token: string): string => {
    const state = getState();
    if (!state.enabled) return token;

    const cached = state.tokenCache.get(token);
    if (cached !== undefined) {
        return cached;
    }

    const { classes, rules } = styleGenerator.parseAndGenerateWithRules(token);
    for (const rule of rules) {
        injectRule(state, rule.hash, rule.css);
    }

    const resolved = classes.join(" ");

    if (state.tokenCache.size >= MAX_TOKEN_CACHE_SIZE) {
        // Evict oldest entry to keep memory bounded in long-lived sessions
        const oldestKey = state.tokenCache.keys().next().value;
        if (oldestKey !== undefined) {
            state.tokenCache.delete(oldestKey);
        }
    }
    state.tokenCache.set(token, resolved);

    return resolved;
};

/**
 * Returns all JIT CSS rules generated during SSR without clearing the buffer.
 */
export const getServerStyles = (): string => {
    const state = getState();
    return Array.from(state.ssrRules.values()).join("\n");
};

/**
 * Returns all pending JIT CSS rules generated during SSR and clears the buffer.
 * Ideal for Next.js App Router `useServerInsertedHTML`.
 */
export const flushServerStyles = (): string => {
    const state = getState();
    if (state.ssrRules.size === 0) return "";
    const css = Array.from(state.ssrRules.values()).join("\n");
    state.ssrRules.clear();
    return css;
};

/**
 * Returns a complete `<style id="zuz-jit-styles" data-zuz-jit="true">...</style>` tag
 * for SSR frameworks (Express, Vite SSR, Pages Router `_document`).
 */
export const getServerStyleTag = (flush = false): string => {
    const state = getState();
    const css = flush ? flushServerStyles() : getServerStyles();
    if (!css) return "";
    return `<style id="${state.styleId}" data-zuz-jit="true">${css}</style>`;
};

/**
 * Clears JIT caches and server rule buffer (primarily for testing).
 */
export const resetZuzJIT = (): void => {
    const state = getState();
    state.tokenCache.clear();
    state.injectedHashes.clear();
    state.ssrRules.clear();
    state.hydratedFromDom = false;
    if (typeof document !== "undefined") {
        const el = document.getElementById(state.styleId);
        if (el) el.remove();
    }
};
