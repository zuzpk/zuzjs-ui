"use client"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DialogProps } from "../comps/Dialog/types";
import { DrawerProps } from "../comps/Drawer/types";
import { GroupProps } from "../comps/Group";
import LayersProvider from "../comps/Layers";
import { SpinnerProps } from "../comps/Spinner/types";
import { ToastPosition, ToastStyle, ToastType } from "../comps/Toast/types";
import { ToolTipTransition } from "../comps/Tooltip/types";
import { setZuzMap } from "../funs/css";
import { animationProps } from "../types";
import { COLORTHEME, TRANSITION_CURVES, TRANSITIONS, Variant } from "../types/enums";
import { ValueOf } from "../types/shared";

const MATCH_MEDIA = `(prefers-color-scheme: dark)`
const SSR = typeof window === 'undefined'

const getResolvedScheme = (): `light` | `dark` => {
    if (SSR || typeof window.matchMedia !== 'function') return `light`
    return window.matchMedia(MATCH_MEDIA).matches ? `dark` : `light`
}

const DEFAULT_THEME_CONTEXT: ThemeContextProps = {
    colorScheme: `system`,
    resolvedScheme: `light`,
    setColorScheme: () => {}
}

type ColorScheme = ValueOf<typeof COLORTHEME>

export interface ThemeConfig {
    /**
     * Auto generated zuzMap.ts
     */
    zuzMap?: Record<string, string>,
    variant?: ValueOf<typeof Variant>,
    group?: GroupProps & {
        fx?: animationProps
    },
    /**
     * Dialog Default Settings
     */
    dialog?: Omit<DialogProps, `id` | `title` | `message` | `action` | `onShow` | `onHide`>,
    /**
     * Drawer Default Settings
     */
    drawer?: Omit<DrawerProps, `as` | `children` | `onClose`>,
    /**
     * App Level Spinner Conf
     */
    spinner?: SpinnerProps,

    /** Toast Default Settings */
    toast?: {
        variant?: ValueOf<typeof Variant>,
        position?: ToastPosition,
        style?: ToastStyle,
        transition?: ValueOf<typeof TRANSITIONS>,
        curve?: ValueOf<typeof TRANSITION_CURVES>,
        type?: ToastType,
        duration?: number,
        progress?: boolean
    },

    /** Tooltip Default Settings */
    tooltip?: {
        variant?: ValueOf<typeof Variant>,
        transition?: ToolTipTransition,
        curve?: ValueOf<typeof TRANSITION_CURVES>,
    },

    /** Enable squircle shapes across app */
    squircle?: boolean
}

export type ThemeContextProps = {
    colorScheme: ColorScheme,
    resolvedScheme: `light` | `dark`,
    setColorScheme: (theme: ColorScheme) => void
} & ThemeConfig

export type ThemeProviderProps = {
    children: ReactNode,
    forceTheme?: ColorScheme,
    storageKey?: string
} & ThemeConfig

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

export const useColorScheme = (ignoreContext?: boolean) : ThemeContextProps | undefined => {

    const context = useContext(ThemeContext)

    if (!context) {
        if ( ignoreContext === true ) return DEFAULT_THEME_CONTEXT
        throw new Error('useColorScheme must be used within a ThemeProvider');
    }

    return context;

}

export const useTheme = useColorScheme

export const ThemeProvider = ({ 
    children, 
    storageKey = `--ucs`,
    forceTheme,
    zuzMap,
    ...conf
} : ThemeProviderProps) => {

    // Synchronously register zuzMap if provided so first-render children resolve hashed classes
    if ( zuzMap ) setZuzMap(zuzMap)
        
    return <Theme 
        storageKey={storageKey} 
        forceTheme={forceTheme}
        {...conf}>{children}</Theme>
    
}

const getTheme = (key: string, fallback: ColorScheme = `system`): ColorScheme => {
    if (SSR) return fallback
    try {
      const saved = window.localStorage.getItem(key)
      if (saved === `light` || saved === `dark` || saved === `system`) {
          return saved
      }
    } catch {
      // Unsupported / private mode
    }
    return fallback
}

const Theme = ({ children, storageKey = `--ucs`, forceTheme, ...config } : ThemeProviderProps) => {

    // Start SSR-deterministically (avoid hydration mismatch), then sync from storage/matchMedia in useEffect
    const [colorScheme, setThemeState] = useState<ColorScheme>(() => forceTheme || `system`)
    const [resolvedTheme, setResolvedTheme] = useState<`light` | `dark`>(() =>
        forceTheme && forceTheme !== `system` ? forceTheme : `light`
    )

    const getCurrentScheme = useCallback((e?: MediaQueryList | MediaQueryListEvent): `light` | `dark` => {
        if (SSR || typeof window.matchMedia !== 'function') return `light`
        const mq = e || window.matchMedia(MATCH_MEDIA)
        return mq.matches ? `dark` : `light`
    }, [])

    const applyColorScheme = useCallback((theme: ColorScheme) => {
        const last: `light` | `dark` = theme === `system` ? getCurrentScheme() : theme
        if (typeof document !== `undefined`) {
            const d = document.documentElement
            d.setAttribute(`color-scheme`, last)
            d.style.colorScheme = last
        }
        setResolvedTheme(last)
    }, [getCurrentScheme])

    const switchColorScheme = useCallback((theme: ColorScheme) => {
        setThemeState(theme);
        try {
            if (!SSR) {
                window.localStorage.setItem(storageKey, theme);
            }
        } catch {
            // Private browsing / quota / disabled storage
        }
        applyColorScheme(theme)
    }, [storageKey, applyColorScheme])

    // Sync initial persisted preference on client mount (hydration-safe)
    useEffect(() => {
        if (forceTheme) {
            setThemeState(forceTheme)
            applyColorScheme(forceTheme)
            return
        }
        const saved = getTheme(storageKey, `system`)
        setThemeState(saved)
        applyColorScheme(saved)
    }, [forceTheme, storageKey, applyColorScheme])

    const withMediaQuery = useCallback((e: MediaQueryListEvent | MediaQueryList) => {
        const activeScheme = forceTheme || colorScheme
        if (activeScheme === 'system') {
            const resolved = getCurrentScheme(e)
            if (typeof document !== `undefined`) {
                const d = document.documentElement
                d.setAttribute(`color-scheme`, resolved)
                d.style.colorScheme = resolved
            }
            setResolvedTheme(resolved)
        }
    }, [colorScheme, forceTheme, getCurrentScheme])

    useEffect(() => {
        if (SSR || typeof window.matchMedia !== 'function') return
        const media = window.matchMedia(MATCH_MEDIA)
        media.addEventListener(`change`, withMediaQuery)
        return () => media.removeEventListener(`change`, withMediaQuery)
    }, [withMediaQuery])

    useEffect(() => {
        if (SSR) return
        const handleStorage = (e: StorageEvent) => {
            if (e.key !== storageKey) return
            if (!e.newValue) {
                switchColorScheme(`system`)
            } else if (e.newValue === `light` || e.newValue === `dark` || e.newValue === `system`) {
                switchColorScheme(e.newValue)
            }
        }

        window.addEventListener(`storage`, handleStorage)
        return () => window.removeEventListener(`storage`, handleStorage)
    }, [storageKey, switchColorScheme])

    useEffect(() => {
        applyColorScheme((forceTheme || colorScheme || `system`) as ColorScheme)
    }, [colorScheme, forceTheme, applyColorScheme])

    useEffect(() => {
        if (!config.squircle || typeof document === `undefined` || typeof CSS === `undefined` || typeof CSS.supports !== `function`) {
            return
        }

        const supportsNative = CSS.supports('corner-shape', 'squircle');
        if (!supportsNative) return;

        const style = document.body.style
        const propsToSet: Record<string, string> = {
            '--corner-shape': 'squircle',
            '--radius-xs': '60px',
            '--radius-sm': '60px',
            '--radius-md': '60px',
            '--radius-lg': '60px',
            '--radius-xl': '70px',
            '--radius-xxl': '90px',
        };
        const prevValues: Record<string, string> = {};
        for (const [k, v] of Object.entries(propsToSet)) {
            prevValues[k] = style.getPropertyValue(k);
            style.setProperty(k, v);
        }

        const existingTag = document.getElementById('--squircle-global-styles');
        const styleTag = (existingTag as HTMLStyleElement | null) || document.createElement('style');
        styleTag.id = '--squircle-global-styles';
        styleTag.textContent = `*:not(.--round) { corner-shape: var(--corner-shape); }`;
        if (!existingTag) {
            document.head.appendChild(styleTag);
        }

        return () => {
            for (const [k, prev] of Object.entries(prevValues)) {
                if (prev) style.setProperty(k, prev);
                else style.removeProperty(k);
            }
            const tag = document.getElementById('--squircle-global-styles');
            if (tag) tag.remove();
        };
    }, [config.squircle])

    const contextValue = useMemo<ThemeContextProps>(() => ({
        colorScheme,
        resolvedScheme: resolvedTheme,
        setColorScheme: switchColorScheme,
        ...config
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [
        colorScheme,
        resolvedTheme,
        switchColorScheme,
        config.variant,
        config.group,
        config.dialog,
        config.drawer,
        config.spinner,
        config.toast,
        config.tooltip,
        config.squircle,
    ]);

    const safeStorageKey = JSON.stringify(storageKey);

    return (
        <ThemeContext value={contextValue}>
            { forceTheme ? null : <script 
                suppressHydrationWarning
                dangerouslySetInnerHTML={{ 
                    __html: `(()=>{try{var t=localStorage.getItem(${safeStorageKey})||"system";if(t==="system"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}if(t!=="light"&&t!=="dark"){t="light";}var d=document.documentElement;d.setAttribute("color-scheme",t);d.style.colorScheme=t;}catch(e){}})();`
                }}
            /> }
            <LayersProvider>
                {children}
            </LayersProvider>
        </ThemeContext>
    );
    
}
