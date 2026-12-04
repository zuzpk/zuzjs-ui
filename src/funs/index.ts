import { cssProps } from "../builder/stylesheet";
import { dynamic, Skeleton } from "../types";
export * from "./jit";
export * from "./scroll-scenes";

export const PACKAGE_NAME = "@zuzjs/ui";

// Valid HTML/SVG attributes whose names overlap with cssProps keys
const NATIVE_DOM_ATTRS = new Set([
    "width",
    "height",
    "color",
    "content",
    "align",
    "direction",
    "x",
    "y",
    "r",
    "fill",
]);

export const cleanProps = <T extends dynamic>( 
    props: T, 
    withProps: string[] = [] 
) : T => {

    const _extras = [ `as`, ...withProps ];
    const _props = { ...props };
    
    for (const k of Object.keys(_props)) {
        if (k in cssProps && !NATIVE_DOM_ATTRS.has(k)) {
            delete _props[k];
        }
    }

    const skeletonProp = (_props as { skeleton?: Skeleton }).skeleton;
    if (skeletonProp && typeof skeletonProp === "object" && skeletonProp.enabled === true) {
        delete _props[`children`];
    }
    
    for (const x of _extras) {
        if (x in _props) delete _props[x];
    }

    return _props;

}

export const splitAtoms = (input: string): string[] => {
    const atoms: string[] = [];
    let current = "";
    let depth = 0;

    for (let i = 0; i < input.length; i++) {
        const char = input[i];

        // Increment depth for any opening bracket/paren
        if (char === '[' || char === '(') {
            depth++;
        }
        // Decrement depth for any closing bracket/paren
        if (char === ']' || char === ')') {
            depth--;
        }

        // Only split on whitespace if we are at the top level (depth 0)
        if (/\s/.test(char) && depth === 0) {
            if (current.trim()) {
                atoms.push(current.trim());
            }
            current = "";
        } else {
            current += char;
        }
    }

    // Push the final remaining atom
    if (current.trim()) {
        atoms.push(current.trim());
    }

    return atoms;
}