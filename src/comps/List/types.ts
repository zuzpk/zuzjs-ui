import { DragType } from "@zuzjs/hooks";
import { CSSProperties, ReactNode } from "react";
import { Props, ValueOf } from "../../types";
import { TRANSITION_CURVES, TRANSITIONS, Variant } from "../../types/enums";
import { animationProps } from "../../types/interfaces";

export type ListItemObject = {
    icon?: ReactNode,
    label?: ReactNode,
    action?: ReactNode,
    className?: string,
    animate?: animationProps,
    onClick?: (event: any) => void,
}

export type ListItemMeta = Props<`li`> & ListItemObject

export type ListItem = ReactNode | ListItemMeta

export type ListRenderContext = {
    index: number,
    isDragging: boolean,
    isOver: boolean,
    canReceive: boolean,
    highlighted: boolean,
    /** True when this item is the active keyboard-navigation selection */
    selected: boolean,
}

export type ListRender<T = ListItem> = (item: T, context: ListRenderContext) => ReactNode

/** Imperative handle exposed via `ref` for programmatic selection control */
export type ListHandler = {
    /** Move the selection to the previous (lower-index) item, clamped to 0 */
    setPrev: () => void;
    /** Move the selection to the next (higher-index) item, clamped to the last index */
    setNext: () => void;
    /** Index of the currently selected item, or null when nothing is selected */
    getSelected: () => number | null;
    /** The underlying <ul>/<ol> DOM element */
    readonly element: HTMLUListElement | HTMLOListElement | null;
}

export type VirtualScrollOptions = {
    /** Height of each item in pixels */
    itemHeight?: number;
    /** Container height in pixels (auto-detected if not provided) */
    height?: number;
    /** Number of items to render outside visible area */
    overscan?: number;
}

export type ListProps = Omit<Props<`ul` | `ol`>, "onSelect"> & {
    /** Visual variant (size) */
    variant?: ValueOf<typeof Variant>,
    /** Array of items to render (ReactNode or ListItemMeta) */
    items: ListItem[],
    /** Layout direction: "cols" (default) or "rows" */
    direction?: "cols" | "rows",
    /** Separator element between items */
    separator?: ReactNode,
    /**
     * Separator element between items
     * @deprecated Use `separator` instead. Kept for backward compatibility.
     */
    seperator?: ReactNode,
    /** Render as <ol> instead of <ul> */
    ol?: boolean,
    /** Enable sortable drag-and-drop reordering within the list */
    sortable?: boolean,
    /** Allow individual items to be dragged */
    itemDraggable?: boolean,
    /** Allow individual items to be drop targets */
    itemDroppable?: boolean,
    /** DnD channel (default: "__zuz_ui_list_item__"). For cross-list dragging, use the same channel on all lists */
    dragChannel?: DragType,
    /** Delay before drag starts in milliseconds (0 = instant) */
    dragDelay?: number,
    /** Visual mode while dragging: "self" (placeholder in-list + floating ghost) or "clone" (faded original + floating ghost) */
    ghostMode?: "self" | "clone",
    /** Duration of drop highlight animation in ms */
    dropHighlightDuration?: number,
    /** Drop highlight animation type (ScaleIn, SlideIn*, FadeIn) */
    dropHighlightTransition?: ValueOf<typeof TRANSITIONS>,
    /** Drop highlight animation curve (Spring, Ease, Linear, etc.) */
    dropHighlightCurve?: ValueOf<typeof TRANSITION_CURVES>,
    /** Custom render function for list items (signature: (item, context) => ReactNode) */
    render?: ListRender<any>,
    /** Content to display when list is empty (string, ReactNode, or custom message) */
    empty?: ReactNode,
    /** Callback when items are reordered. For cross-list moves, handle items leaving/entering other lists here */
    onSort?: (items: ListItem[], context: { from: number, to: number, item: ListItem }) => void,
    /** Virtual scrolling config for large lists */
    virtual?: VirtualScrollOptions,
    /** CSS list-style property */
    listStyle?: CSSProperties[`listStyle`] | string,
    hoverable?: boolean,
    /** Enable arrow-key (up/down) navigation to move a selection across items */
    keyboardNavigation?: boolean,
    /** Index selected by default when keyboardNavigation is enabled (defaults to 0) */
    defaultSelected?: number,
    /** Fired when Enter is pressed on the keyboard-selected item (signature: (item, index) => void). Note: overrides the native DOM onSelect handler */
    onSelect?: (item: ListItem, index: number) => void,
    /** Fired when any item is clicked (signature: (item, index, event) => void). Works with both object-meta items and custom `render`. The per-item `onClick` in item meta still runs first. */
    onItemClick?: (item: ListItem, index: number, event: any) => void,
}