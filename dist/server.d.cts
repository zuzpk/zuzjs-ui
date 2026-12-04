import { Ref, ElementType, ComponentPropsWithoutRef } from 'react';
import { UseDragSpecFactory, UseDropSpecFactory, TimelineLayer, ScrollPhysicsOptions, TimelineEntry } from '@zuzjs/hooks';

declare const AVATAR: {
    readonly Circle: "CIRCLE";
    readonly Square: "SQUARE";
};
declare const SKELETON: {
    readonly Default: "DEFAULT";
    readonly Circle: "CIRCLE";
};
declare const COLORTHEME: {
    readonly Light: "light";
    readonly Dark: "dark";
    readonly System: "system";
};
declare const CHECKBOX: {
    readonly Default: "DEFAULT";
    readonly Switch: "SWITCH";
};
declare const POSITION: {
    readonly Auto: "auto";
    readonly Top: "top";
    readonly Bottom: "bottom";
    readonly Left: "left";
    readonly Right: "right";
};
declare const Position: {
    readonly Auto: "auto";
    readonly Top: "top";
    readonly Bottom: "bottom";
    readonly Left: "left";
    readonly Right: "right";
};
declare const ORIGIN: {
    readonly TopLeft: "top left";
    readonly TopRight: "top right";
    readonly TopCenter: "top center";
    readonly BottomLeft: "bottom left";
    readonly BottomRight: "bottom right";
};
declare const OriginType: {
    readonly TopLeft: "top left";
    readonly TopRight: "top right";
    readonly TopCenter: "top center";
    readonly BottomLeft: "bottom left";
    readonly BottomRight: "bottom right";
};
declare const PLACEMENTS: {
    readonly Top: "top";
    readonly TopStart: "top-start";
    readonly TopCenter: "top-center";
    readonly TopEnd: "top-end";
    readonly Bottom: "bottom";
    readonly BottomStart: "bottom-start";
    readonly BottomCenter: "bottom-center";
    readonly BottomEnd: "bottom-end";
    readonly Left: "left";
    readonly LeftStart: "left-start";
    readonly LeftCenter: "left-center";
    readonly LeftEnd: "left-end";
    readonly Right: "right";
    readonly RightStart: "right-start";
    readonly RightCenter: "right-center";
    readonly RightEnd: "right-end";
};
declare const Variant: {
    readonly XSmall: "xs";
    readonly Small: "sm";
    readonly Medium: "md";
    readonly Large: "lg";
    readonly XLarge: "xl";
};
declare const SORT: {
    readonly Asc: "ASC";
    readonly Desc: "DESC";
};
declare const DATATYPE: {
    readonly String: "STRING";
    readonly Number: "NUMBER";
    readonly Boolean: "BOOLEAN";
    readonly Array: "ARRAY";
    readonly Object: "OBJECT";
    readonly Date: "DATE";
    readonly Time: "TIME";
    readonly DateTime: "DATETIME";
    readonly File: "FILE";
};
declare const FORMVALIDATION_STYLE: {
    readonly Dots: "DOTS";
};
declare const FORMVALIDATION: {
    readonly IPV4: "IPV4";
    readonly IPV6: "IPV6";
    readonly Email: "EMAIL";
    readonly Uri: "URI";
    readonly Password: "PASSWORD";
    readonly MatchField: "MATCHFIELD";
    readonly Pattern: "*";
    readonly GreaterThan: "GREATER_THAN";
    readonly NotEmpty: "NOT_EMPTY";
    readonly NotMinusOne: "NOT_MINUS_ONE";
    /** Ensures date is not in the past (includes today) */
    readonly MinDateToday: "MIN_DATE_TODAY";
    /** Ensures date is after a specific threshold */
    readonly MinDate: "MIN_DATE";
    /** Ensures date does not exceed today or a specific threshold */
    readonly MaxDate: "MAX_DATE";
};
declare const ALERT: {
    readonly Default: "default";
    readonly Success: "success";
    readonly Error: "error";
    readonly Warning: "warning";
    readonly Info: "info";
    readonly Primary: "primary";
    readonly Secondary: "secondary";
    readonly Neutral: "neutral";
    readonly Critical: "critical";
    readonly CriticalOutline: "critical-outline";
    readonly Tip: "tip";
    readonly Draft: "draft";
};
declare const TRANSITION_CURVES: {
    readonly Spring: "SPRING";
    readonly Ease: "EASE";
    readonly EaseIn: "EASEIN";
    readonly EaseOut: "EASEOUT";
    readonly Liquid: "LIQUID";
    readonly EaseInOut: "EASEINOUT";
    readonly EaseOutBack: "EASEOUTBACK";
    readonly Bounce: "BOUNCE";
    readonly Linear: "LINEAR";
};
declare const TRANSITIONS: {
    readonly FadeIn: "FADE_IN";
    readonly ScaleIn: "SCALE_IN";
    readonly SlideInTop: "SLIDE_FROM_TOP";
    readonly SlideInRight: "SLIDE_FROM_RIGHT";
    readonly SlideInBottom: "SLIDE_FROM_BOTTOM";
    readonly SlideInTopScale: "SLIDE_FROM_TOP_SCALE";
    readonly SlideInBottomScale: "SLIDE_FROM_BOTTOM_SCALE";
    readonly SlideInLeft: "SLIDE_FROM_LEFT";
    readonly Zoom: "ZOOM";
    readonly Bounce: "BOUNCE";
    readonly Flip: "FLIP";
    readonly Rotate: "ROTATE";
    readonly Pulse: "PULSE";
    readonly Shake: "SHAKE";
};
declare const Status: {
    readonly None: "none";
    readonly Success: "success";
    readonly Error: "error";
    readonly Idle: "idle";
    readonly Dead: "dead";
};
declare const SHEET: {
    readonly Dialog: "DIALOG";
    readonly Default: "DEFAULT";
    readonly Error: "ERROR";
    readonly Success: "SUCCESS";
    readonly Warn: "WARN";
    readonly Promise: "PROMISE";
    readonly Confirm: "CONFIRM";
};
declare const DIALOG: {
    readonly Dialog: "DIALOG";
    readonly Default: "DEFAULT";
    readonly Error: "ERROR";
    readonly Success: "SUCCESS";
    readonly Warn: "WARN";
    readonly Promise: "PROMISE";
    readonly Confirm: "CONFIRM";
};
declare const SHEET_ACTION_POSITION: {
    readonly Left: "LEFT";
    readonly Right: "RIGHT";
    readonly Center: "CENTER";
};
declare const DIALOG_ACTION_POSITION: {
    readonly Left: "LEFT";
    readonly Right: "RIGHT";
    readonly Center: "CENTER";
};
declare const PROGRESS: {
    readonly Bar: "BAR";
    readonly Ring: "RING";
};
declare const SLIDER: {
    readonly Default: "range";
    readonly Text: "number";
};
declare const RADIO: {
    readonly Default: "DEFAULT";
    readonly Card: "CARD";
};
declare const FILTER: {
    readonly Gooey: "gooey";
};
declare const DRAWER_SIDE: {
    readonly Left: "LEFT";
    readonly Right: "RIGHT";
    readonly Top: "TOP";
    readonly Bottom: "BOTTOM";
};

declare const cssProps: {
    readonly alignContent: "align-content";
    readonly alignItems: "align-items";
    readonly alignSelf: "align-self";
    readonly animation: "animation";
    readonly animationDelay: "animation-delay";
    readonly animationDirection: "animation-direction";
    readonly animationDuration: "animation-duration";
    readonly animationFillMode: "animation-fill-mode";
    readonly animationIterationCount: "animation-iteration-count";
    readonly animationName: "animation-name";
    readonly animationPlayState: "animation-play-state";
    readonly animationTimingFunction: "animation-timing-function";
    readonly background: "background";
    readonly bg: "background";
    readonly backgroundColor: "background-color";
    readonly backgroundImage: "background-image";
    readonly bgi: "background-image";
    readonly bgc: "background-color";
    readonly backgroundOrigin: "background-origin";
    readonly backgroundPosition: "background-position";
    readonly backgroundRepeat: "background-repeat";
    readonly backgroundSize: "background-size";
    readonly backfaceVisibility: "backface-visibility";
    readonly backgroundAttachment: "background-attachment";
    readonly backgroundBlendMode: "background-blend-mode";
    readonly backgroundClip: "background-clip";
    readonly "bg-clip": "background-clip";
    readonly border: "border";
    readonly borderBottom: "border-bottom";
    readonly borderBottomColor: "border-bottom-color";
    readonly borderBottomStyle: "border-bottom-style";
    readonly borderBottomWidth: "border-bottom-width";
    readonly borderCollapse: "border-collapse";
    readonly borderColor: "border-color";
    readonly borderImage: "border-image";
    readonly borderImageOutset: "border-image-outset";
    readonly borderImageRepeat: "border-image-repeat";
    readonly borderImageSlice: "border-image-slice";
    readonly borderImageSource: "border-image-source";
    readonly borderImageWidth: "border-image-width";
    readonly borderLeft: "border-left";
    readonly borderLeftColor: "border-left-color";
    readonly borderLeftStyle: "border-left-style";
    readonly borderLeftWidth: "border-left-width";
    readonly borderRight: "border-right";
    readonly borderRightColor: "border-right-color";
    readonly borderRightStyle: "border-right-style";
    readonly borderRightWidth: "border-right-width";
    readonly borderSpacing: "border-spacing";
    readonly borderStyle: "border-style";
    readonly borderTop: "border-top";
    readonly borderTopColor: "border-top-color";
    readonly borderTopStyle: "border-top-style";
    readonly borderTopWidth: "border-top-width";
    readonly borderWidth: "border-width";
    readonly borderRadius: "border-radius";
    readonly r: "border-radius";
    readonly radius: "border-radius";
    readonly borderTopLeftRadius: "border-top-left-radius";
    readonly rtl: "border-top-left-radius";
    readonly borderTopRightRadius: "border-top-right-radius";
    readonly rtr: "border-top-right-radius";
    readonly borderBottomLeftRadius: "border-bottom-left-radius";
    readonly rbl: "border-bottom-left-radius";
    readonly borderBottomRightRadius: "border-bottom-right-radius";
    readonly rbr: "border-bottom-right-radius";
    readonly bottom: "bottom";
    readonly boxDecorationBreak: "box-decoration-break";
    readonly boxShadow: "box-shadow";
    readonly shadow: "box-shadow";
    readonly boxSizing: "box-sizing";
    readonly captionSide: "caption-side";
    readonly caretColor: "caret-color";
    readonly "@charset": "@charset";
    readonly clear: "clear";
    readonly clip: "clip-path";
    readonly clipPath: "clip-path";
    readonly color: "color";
    readonly c: "color";
    readonly columnCount: "column-count";
    readonly columnFill: "column-fill";
    readonly columnGap: "column-gap";
    readonly colGap: "column-gap";
    readonly columnRule: "column-rule";
    readonly columnRuleColor: "column-rule-color";
    readonly columnRuleStyle: "column-rule-style";
    readonly columnRuleWidth: "column-rule-width";
    readonly columnSpan: "column-span";
    readonly columnWidth: "column-width";
    readonly columns: "columns";
    readonly content: "content";
    readonly counterIncrement: "counter-increment";
    readonly counterReset: "counter-reset";
    readonly cursor: "cursor";
    readonly direction: "direction";
    readonly display: "display";
    readonly emptyCells: "empty-cells";
    readonly filter: "filter";
    readonly flex: "flex";
    readonly flexBasis: "flex-basis";
    readonly flexDirection: "flex-direction";
    readonly flexDir: "flex-direction";
    readonly flexFlow: "flex-flow";
    readonly flexGrow: "flex-grow";
    readonly flexShrink: "flex-shrink";
    readonly shrink: "flex-shrink";
    readonly flexWrap: "flex-wrap";
    readonly float: "float";
    readonly font: "font";
    readonly fontFamily: "font-family";
    readonly fontKerning: "font-kerning";
    readonly s: "font-size";
    readonly fs: "font-size";
    readonly fontSize: "font-size";
    readonly fontSizeAdjust: "font-size-adjust";
    readonly fontStretch: "font-stretch";
    readonly fontStyle: "font-style";
    readonly fontVariant: "font-variant";
    readonly fontWeight: "font-weight";
    readonly b: "font-weight";
    readonly gap: "gap";
    readonly grid: "grid";
    readonly gridArea: "grid-area";
    readonly gridAutoColumns: "grid-auto-columns";
    readonly gridAutoFlow: "grid-auto-flow";
    readonly gridAutoRows: "grid-auto-rows";
    readonly gridColumn: "grid-column";
    readonly gridColumnEnd: "grid-column-end";
    readonly gridColumnGap: "grid-column-gap";
    readonly gridColumnStart: "grid-column-start";
    readonly gridGap: "grid-gap";
    readonly gridRow: "grid-row";
    readonly gridRowEnd: "grid-row-end";
    readonly gridRowGap: "grid-row-gap";
    readonly gridRowStart: "grid-row-start";
    readonly gridTemplate: "grid-template";
    readonly gridTemplateAreas: "grid-template-areas";
    readonly "grid-areas": "grid-template-areas";
    readonly gridTemplateColumns: "grid-template-columns";
    readonly "grid-cols": "grid-template-columns";
    readonly gridTemplateRows: "grid-template-rows";
    readonly "grid-rows": "grid-template-rows";
    readonly hangingPunctuation: "hanging-punctuation";
    readonly hyphens: "hyphens";
    readonly isolation: "isolation";
    readonly justifyContent: "justify-content";
    readonly left: "left";
    readonly letterSpacing: "letter-spacing";
    readonly spacing: "letter-spacing";
    readonly lineHeight: "line-height";
    readonly lh: "line-height";
    readonly listStyle: "list-style";
    readonly listStyleImage: "list-style-image";
    readonly listStylePosition: "list-style-position";
    readonly listStyleType: "list-style-type";
    readonly aspectRatio: "aspect-ratio";
    readonly margin: "margin";
    readonly m: "margin";
    readonly marginBottom: "margin-bottom";
    readonly mb: "margin-bottom";
    readonly marginLeft: "margin-left";
    readonly ml: "margin-left";
    readonly marginRight: "margin-right";
    readonly mr: "margin-right";
    readonly marginTop: "margin-top";
    readonly mt: "margin-top";
    readonly height: "height";
    readonly h: "height";
    readonly minHeight: "min-height";
    readonly minH: "min-height";
    readonly maxHeight: "max-height";
    readonly maxH: "max-height";
    readonly width: "width";
    readonly w: "width";
    readonly minWidth: "min-width";
    readonly minW: "min-width";
    readonly maxWidth: "max-width";
    readonly maxW: "max-width";
    readonly mixBlendMode: "mix-blend-mode";
    readonly objectFit: "object-fit";
    readonly fit: "object-fit";
    readonly objectPosition: "object-position";
    readonly opacity: "opacity";
    readonly order: "order";
    readonly outline: "outline";
    readonly outlineColor: "outline-color";
    readonly outlineOffset: "outline-offset";
    readonly outlineStyle: "outline-style";
    readonly outlineWidth: "outline-width";
    readonly overflow: "overflow";
    readonly overflowX: "overflow-x";
    readonly overflowY: "overflow-y";
    readonly padding: "padding";
    readonly p: "padding";
    readonly paddingBottom: "padding-bottom";
    readonly pb: "padding-bottom";
    readonly paddingLeft: "padding-left";
    readonly pl: "padding-left";
    readonly paddingRight: "padding-right";
    readonly pr: "padding-right";
    readonly paddingTop: "padding-top";
    readonly pt: "padding-top";
    readonly pageBreakAfter: "page-break-after";
    readonly pageBreakBefore: "page-break-before";
    readonly pageBreakInside: "page-break-inside";
    readonly perspective: "perspective";
    readonly perspectiveOrigin: "perspective-origin";
    readonly pointerEvents: "pointer-events";
    readonly position: "position";
    readonly quotes: "quotes";
    readonly resize: "resize";
    readonly right: "right";
    readonly scrollBehavior: "scroll-behavior";
    readonly tabSize: "tab-size";
    readonly tableLayout: "table-layout";
    readonly align: "text-align";
    readonly textAlign: "text-align";
    readonly textAlignLast: "text-align-last";
    readonly textDecoration: "text-decoration";
    readonly td: "text-decoration";
    readonly textDecorationColor: "text-decoration-color";
    readonly textDecorationLine: "text-decoration-line";
    readonly textDecorationStyle: "text-decoration-style";
    readonly textIndent: "text-indent";
    readonly textJustify: "text-justify";
    readonly textOverflow: "text-overflow";
    readonly textShadow: "text-shadow";
    readonly textTransform: "text-transform";
    readonly textStroke: "-webkit-text-stroke";
    readonly top: "top";
    readonly transform: "transform";
    readonly transformOrigin: "transform-origin";
    readonly origin: "transform-origin";
    readonly transformStyle: "transform-style";
    readonly transition: "transition";
    readonly transitionDelay: "transition-delay";
    readonly transitionDuration: "transition-duration";
    readonly transitionProperty: "transition-property";
    readonly transitionTimingFunction: "transition-timing-function";
    readonly unicodeBidi: "unicode-bidi";
    readonly userSelect: "user-select";
    readonly verticalAlign: "vertical-align";
    readonly visibility: "visibility";
    readonly whiteSpace: "white-space";
    readonly wordBreak: "word-break";
    readonly wordSpacing: "word-spacing";
    readonly textWrap: "text-wrap";
    readonly wordWrap: "word-wrap";
    readonly writingMode: "writing-mode";
    readonly zIndex: "z-index";
    readonly backdropFilter: "backdrop-filter";
    readonly placeItems: "place-items";
    readonly placeContent: "place-content";
    readonly corner: "corner-shape";
    readonly ph: "padding-left:__VALUE__;padding-right:__VALUE__;";
    readonly pv: "padding-top:__VALUE__;padding-bottom:__VALUE__;";
    readonly mh: "margin-left:__VALUE__;margin-right:__VALUE__;";
    readonly mv: "margin-top:__VALUE__;margin-bottom:__VALUE__;";
    readonly translate: "translate: __VALUE__;";
    readonly translateX: "translate: __VALUE__ 0px 0px;";
    readonly translateY: "translate: 0px __VALUE__ 0px;";
    readonly translateZ: "translate: 0px 0px __VALUE__;";
    readonly x: "translate: __VALUE__ 0px 0px;";
    readonly y: "translate: 0px __VALUE__ 0px;";
    readonly z: "translate: 0px 0px __VALUE__;";
    readonly rotate: "rotate: __VALUE__;";
    readonly rotateX: "rotate: 1 0 0 __VALUE__;";
    readonly rotateY: "rotate: 0 1 0 __VALUE__;";
    readonly rotateZ: "rotate: 0 0 1 __VALUE__;";
    readonly rotate3d: "rotate: __X__ __Y__ __Z__ __A__;";
    readonly scale: "scale: __VALUE__;";
    readonly view: "perspective: __VALUE__;";
    readonly anim: "transition: all __VALUE__ __CURVE__ __DELAY__;";
    readonly blur: "filter: blur(__VALUE__);";
    readonly saturate: "filter: saturate(__VALUE__);";
    readonly brightness: "filter: brightness(__VALUE__);";
    readonly ratio: "aspect-ratio: __VALUE__;";
    readonly extend: "@extend __VALUE__;";
    readonly keyframes: "animation: __NAME__ __DURATION__ __CURVE__ __ITERATIONS__;";
    readonly play: "animation: __NAME__ __DURATION__ __CURVE__ __ITERATIONS__;";
};
declare const cssDirect: {
    readonly content: "content:'';";
    readonly bold: "font-weight: bold;";
    readonly grid: "display:grid;";
    readonly flex: "display:flex;";
    readonly "flex-1": "flex:1;";
    readonly "flex-2": "flex:2;";
    readonly "flex-3": "flex:3;";
    readonly wrap: "flex-wrap:wrap;";
    readonly cols: "flex-direction:column;";
    readonly "cols-reverse": "flex-direction:column-reverse;";
    readonly "cols-rev": "flex-direction:column-reverse;";
    readonly ase: "align-self:flex-end;";
    readonly ass: "align-self:flex-start;";
    readonly ais: "align-items:flex-start;";
    readonly aib: "align-items:baseline;";
    readonly aic: "align-items:center;";
    readonly "align-items-center": "align-items:center;";
    readonly aie: "align-items:flex-end;";
    readonly jcs: "justify-content:flex-start;";
    readonly jcc: "justify-content:center;";
    readonly jce: "justify-content:flex-end;";
    readonly jcb: "justify-content:space-between;";
    readonly jca: "justify-content:space-around;";
    readonly pis: "place-items:start";
    readonly pie: "place-items:end";
    readonly pic: "place-items:center";
    readonly pist: "place-items:stretch";
    readonly pcs: "place-content:start";
    readonly pcc: "place-content:center";
    readonly pce: "place-content:end";
    readonly pcst: "place-content:stretch";
    readonly tal: "text-align: left;";
    readonly tac: "text-align: center;";
    readonly tar: "text-align: right;";
    readonly tas: "text-align: justify;";
    readonly fill: "top: 0px;left: 0px;right: 0px;bottom: 0px;";
    readonly rel: "position:relative;";
    readonly abs: "position:absolute;";
    readonly fixed: "position:fixed;";
    readonly sticky: "position:sticky;";
    readonly abc: "top:50%;left:50%;--abc-x:-50%;--abc-y:-50%;translate:calc(var(--abc-x) + var(--fx-x, 0px) + var(--fx-enter-x, 0px)) calc(var(--abc-y) + var(--fx-y, 0px) + var(--fx-enter-y, 0px));";
    readonly tdn: "text-decoration:none;";
    readonly tdu: "text-decoration:underline;";
    readonly nous: "user-select:none;";
    readonly nope: "pointer-events:none;";
    readonly "pe-none": "pointer-events:none;";
    readonly "pe-auto": "pointer-events:auto;";
    readonly "3d": "transform-style: preserve-3d;";
    readonly hide: "display: none;";
    readonly block: "display: block;";
    readonly inlineblock: "display: inline-block;";
    readonly "center-h": "left: 50%;--abc-x: -50%;translate: calc(var(--abc-x) + var(--fx-x, 0px) + var(--fx-enter-x, 0px)) calc(var(--fx-y, 0px) + var(--fx-enter-y, 0px));";
    readonly "center-x": "left: 50%;--abc-x: -50%;translate: calc(var(--abc-x) + var(--fx-x, 0px) + var(--fx-enter-x, 0px)) calc(var(--fx-y, 0px) + var(--fx-enter-y, 0px));";
    readonly "center-v": "top: 50%;--abc-y: -50%;translate: calc(var(--fx-x, 0px) + var(--fx-enter-x, 0px)) calc(var(--abc-y) + var(--fx-y, 0px) + var(--fx-enter-y, 0px));";
    readonly "center-y": "top: 50%;--abc-y: -50%;translate: calc(var(--fx-x, 0px) + var(--fx-enter-x, 0px)) calc(var(--abc-y) + var(--fx-y, 0px) + var(--fx-enter-y, 0px));";
    readonly "no-overflow": "overflow: hidden;";
    readonly "no-overflow-x": "overflow-x: hidden;";
    readonly "no-overflow-y": "overflow-y: hidden;";
    readonly "overflow-x": "overflow-x: auto;";
    readonly "overflow-y": "overflow-y: auto;";
    readonly "scroll-x": "overflow-x: auto;";
    readonly "scroll-y": "overflow-y: auto;";
    readonly "space-pre": "white-space: pre;";
    readonly "white-space-pre": "white-space: pre;";
    readonly "text-wrap": "width: 98%;white-space: nowrap;overflow: hidden;text-overflow: ellipsis;";
    readonly "text-clip": "color: transparent;background-clip: text;-webkit-background-clip: text;";
    readonly "word-break": "word-break: break-word;";
    readonly uppercase: "text-transform: uppercase;";
    readonly lowercase: "text-transform: lowercase;";
    readonly capitalize: "text-transform: capitalize;";
    readonly italic: "font-style: italic;";
    readonly "ratio-square": "aspect-ratio: 1 / 1;";
    readonly "ratio-video": "aspect-ratio: 16 / 9;";
    readonly "ratio-monitor": "aspect-ratio: 21 / 9;";
    readonly "ratio-photo": "aspect-ratio: 4 / 3;";
    readonly "ratio-portrait": "aspect-ratio: 3 / 4;";
    readonly "ratio-tall": "aspect-ratio: 9 / 16;";
    readonly "backdrop-blur": "backdrop-filter: blur(10px);";
    readonly "backdrop-blur-sm": "backdrop-filter: blur(4px);";
    readonly "backdrop-blur-md": "backdrop-filter: blur(8px);";
    readonly "backdrop-blur-lg": "backdrop-filter: blur(12px);";
    readonly "backdrop-blur-xl": "backdrop-filter: blur(16px);";
    readonly "backdrop-blur-xxl": "backdrop-filter: blur(24px);";
    readonly "backdrop-blur-2xl": "backdrop-filter: blur(24px);";
};

type DirectKeys = keyof typeof cssDirect;
type PropKeys = `${Extract<keyof typeof cssProps, string>}:`;
type ZuzCommonValues = DirectKeys | PropKeys;
type ZuzStyleString = ZuzCommonValues | (string & {});
type cssShortKey = keyof cssShortKeys;
type cssShortKeys = {
    w: string | number;
    minW: string | number;
    maxW: string | number;
    h: string | number;
    minH: string | number;
    maxH: string | number;
    x: string | number;
    y: string | number;
    z: string | number;
    r: string | number;
    rx: string | number;
    ry: string | number;
    rz: string | number;
    s: string | number;
    sx: string | number;
    sy: string | number;
    sz: string | number;
};

type ZuzTimelineProp = TimelineLayer | string;
interface ZuzProps {
    /** CSS Styles, such as "w:100" for "width: 100px"; */
    as?: ZuzStyleString | ZuzStyleString[];
    /** Props to remove after processing so it won't appear in DOM */
    propsToRemove?: string[];
    /** Additional class names for styling the component */
    className?: string;
    /** Skeleton placeholder configuration using {@link Skeleton} */
    skeleton?: Skeleton;
    /** Animation configuration using {@link animationProps} */
    fx?: animationProps;
    transition?: ValueOf<typeof TRANSITIONS>;
    /** Makes Component Draggable */
    draggable?: boolean;
    dragOptions?: UseDragSpecFactory<any, Record<string, unknown>>;
    /** Makes Component Droppable */
    droppable?: boolean;
    dropOptions?: UseDropSpecFactory<any, Record<string, unknown>>;
    busy?: boolean;
    stripes?: `background` | `overlay`;
    /**
     * Timeline binding for this element.
     *
     * Pass a full layer object to register a new layer:
     * ```tsx
     * <Box timeline={{ id: "hero", entry: { y: [80, 0, "$spring"] } }}>…</Box>
     * ```
     *
     * Pass a string id to reuse effects from an already-registered layer:
     * ```tsx
     * <Text timeline="hero">Repeated animated text</Text>
     * ```
     */
    timeline?: ZuzTimelineProp;
    /**
     * Marks this element as the timeline measurement root for the nearest `TimelineProvider`.
     * Use this when your app scrolls inside an inner container (e.g. custom `ScrollView`).
     */
    timelineRoot?: boolean;
    textSize?: string | number;
    square?: boolean;
    /**
     * Scroll physics configuration for applying transform effects based on scroll position.
     * Enables smooth animations like parallax, scaling, and rotation effects.
     */
    scrollPhysics?: ScrollPhysicsOptions;
    /**
     * Reference to a custom scroll container (e.g., ScrollView).
     * If not provided, uses window scroll events.
     */
    scrollContainer?: Ref<HTMLElement>;
}
interface BoxProps extends Partial<Props<`div`>> {
    name?: string;
    ref?: Ref<HTMLDivElement>;
    cols?: boolean;
    with?: WithFormValidation;
}
interface parallaxEffectProps {
    lerpFactor?: number;
    x?: number;
    y?: number;
    multiplier?: number;
    xMultiplier?: number;
    yMultiplier?: number;
}
/**
 * `animationProps` defines the properties to control animation effects
 * applied to elements. Supports transitions with timing configurations.
 */
interface animationProps {
    /**
     * Specifies the type of transition to apply, based on predefined
     * {@link Transitions}
     */
    transition?: ValueOf<typeof TRANSITIONS>;
    /** This will be removed / added to default calculations for x, y */
    offset?: number;
    /** Starting style properties for the animation */
    from?: dynamic;
    /** Target style properties after the animation completes */
    to?: dynamic;
    /** Target style properties for exit animation */
    exit?: dynamic;
    /** Condition that determines when the animation should trigger */
    when?: boolean;
    /** Duration of the animation in milliseconds */
    duration?: number;
    /** Delay before the animation starts, in milliseconds */
    delay?: number;
    /** Easing curve applied to the animation, as a string or {@link TransitionCurves} */
    curve?: string | ValueOf<typeof TRANSITION_CURVES>;
    scroll?: parallaxEffectProps;
    mouse?: parallaxEffectProps;
    /** Clear fx on animation end */
    clearAtEnd?: boolean;
}
/**
 * `Skeleton` defines properties for a skeleton loader, used to indicate
 * loading states with placeholders.
 */
interface Skeleton {
    /**
     * Determines if the skeleton is enabled or disabled.
     * @example
     * enabled: true
     */
    enabled: boolean;
    /** Skeleton type, based on predefined {@link SKELETON} options
     * @example
     * type: SKELETON.CIRCLE
    */
    type?: ValueOf<typeof SKELETON>;
    /** General size of the skeleton, or can specify width/height separately
     * @example
     * size: 100 | 100px | 100%
    */
    size?: number | string;
    /** Default size of the skeleton if `size` is not specified
     * @default 100%
     * @example
     * defaultSize: 100 | 100px | 100%
    */
    defaultSize?: number | string;
    /** Width of the skeleton placeholder
     * @example
     * width: 100 | 100px | 100%
    */
    width?: number | string;
    /** Height of the skeleton placeholder
     * @example
     * height: 100 | 100px | 100%
    */
    height?: number | string;
    /** Border radius for the skeleton, allowing rounded corners */
    radius?: number | string;
}
interface LayerHandler {
    inBackground?: boolean;
    forceClose?: boolean;
    forceLoading?: boolean;
    /** Soft-close request token: routes through the component's tryClose (respects dirty guard). */
    requestClose?: number;
}
interface DialogController {
    id: number;
    setLoading: (mod: boolean) => void;
    setDirty: (dirty: boolean) => void;
    hide: () => void;
}
interface DrawerController {
    id: number;
    setLoading: (mod: boolean) => void;
    setDirty: (dirty: boolean) => void;
    close: () => void;
}

/**
 * Converts a "const object" into a union of its values.
 * Equivalent to: typeof Obj[keyof typeof Obj]
 */
type ValueOf<T> = T[keyof T];
type dynamic = {
    [x: string]: any;
};
type Props<T extends ElementType> = ZuzProps & Omit<ComponentPropsWithoutRef<T>, keyof ZuzProps>;
type FormInputs = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type FormValidation = ValueOf<typeof FORMVALIDATION>;
type WithFormValidation = FormValidation | `${FormValidation}${string}`;
type AnimationTransition = `back` | `expo` | `sine` | `power` | `circ` | `bounce` | `elastic` | `ease` | `spring` | `liquid`;
type Placement = ValueOf<typeof PLACEMENTS>;
type Appearance = `solid` | `subtle` | `surface` | `outline` | `ghost` | `plain` | `link`;
type Country = {
    name: string;
    code: string;
    dialCode: string;
};

declare const Countries: Country[];

declare const VERSION = "1.1.46";

interface ZuzJITConfig {
    /** Enable runtime & SSR JIT CSS generation for dynamic `as` tokens not present in `zuzMap`. Default: `true`. */
    enabled?: boolean;
    /** DOM `<style>` element id used for client injection and SSR hydration. Default: `"zuz-jit-styles"`. */
    styleId?: string;
}
/**
 * Configure the Zuz JIT runtime/SSR CSS engine.
 */
declare const configureZuzJIT: (options: ZuzJITConfig) => void;
declare const isZuzJITEnabled: () => boolean;
/**
 * Resolves a dynamic utility token (e.g. `w:240`, `bg:#ff00aa`, `&hover(c:white)`, `@md(p:20)`)
 * into deterministic atomic class names and injects the corresponding CSS rules on client or collects them on SSR.
 * Custom class names (e.g. `--card`, `my-class`) are passed through untouched without emitting CSS.
 */
declare const resolveDynamicToken: (token: string) => string;
/**
 * Returns all JIT CSS rules generated during SSR without clearing the buffer.
 */
declare const getServerStyles: () => string;
/**
 * Returns all pending JIT CSS rules generated during SSR and clears the buffer.
 * Ideal for Next.js App Router `useServerInsertedHTML`.
 */
declare const flushServerStyles: () => string;
/**
 * Returns a complete `<style id="zuz-jit-styles" data-zuz-jit="true">...</style>` tag
 * for SSR frameworks (Express, Vite SSR, Pages Router `_document`).
 */
declare const getServerStyleTag: (flush?: boolean) => string;
/**
 * Clears JIT caches and server rule buffer (primarily for testing).
 */
declare const resetZuzJIT: () => void;

interface ScrollSceneConfig {
    start: number;
    inEnd: number;
    outStart: number;
    end: number;
    fromY?: string;
    atY?: string;
    outY?: string;
    fromOpacity?: number;
    atOpacity?: number;
    outOpacity?: number;
    easing?: string;
    willChange?: string;
    entry?: ScrollEntryConfig;
}
interface ScrollEntryLegacyConfig {
    fromY?: string;
    toY?: string;
    fromOpacity?: number;
    toOpacity?: number;
    fromScale?: number;
    toScale?: number;
}
interface ScrollEntryConfig extends Partial<TimelineEntry>, ScrollEntryLegacyConfig {
    duration?: number;
    delay?: number;
    easing?: string;
}
interface ScrollTrackKeyframe {
    at: number;
    y?: string;
    opacity?: number;
    scale?: number;
}
interface ScrollTrackConfig {
    keyframes: ScrollTrackKeyframe[];
    timeline?: string;
    easing?: string;
    willChange?: string;
    entry?: ScrollEntryConfig;
}
interface ScrollScenesConfig {
    id: string;
    timeline?: string;
    scrollContainerSelector?: string;
    scenes: Record<string, ScrollSceneConfig>;
    tracks?: Record<string, ScrollTrackConfig>;
}
interface ScrollScenesModel {
    id: string;
    scopeClass: string;
    timelineName: string;
    scrollContainerSelector?: string;
    entryNames: Record<string, boolean>;
    panelClasses: Record<string, string>;
    trackClasses: Record<string, string>;
    allClasses: Record<string, string>;
    fallbackLayers: Record<string, TimelineLayer>;
    cssText: string;
}
declare const buildScrollScenesModel: (config: ScrollScenesConfig) => ScrollScenesModel;

declare const PACKAGE_NAME = "@zuzjs/ui";
declare const cleanProps: <T extends dynamic>(props: T, withProps?: string[]) => T;
declare const splitAtoms: (input: string) => string[];

declare const setZuzMap: (map: Record<string, string>) => void;
declare const getZuzMap: () => Record<string, string>;
/**
 * Converts Zuz utility strings or arrays into hashed class names.
 * Uses static `zuzMap` entries when available and seamlessly falls back
 * to the runtime/SSR JIT CSS engine for dynamic values (e.g. `w:${width}`).
 */
declare const buildClassString: (input: ZuzStyleString | ZuzStyleString[]) => string;
/**
 * Standalone CSS utility for non-zuzjs components.
 */
declare const css: (input: ZuzStyleString | ZuzStyleString[]) => string;
declare const buildWithStyles: (source: dynamic) => dynamic;
declare const getAnimationCurve: (curve?: string | ValueOf<typeof TRANSITION_CURVES>) => string;
declare const animationTransition: (transition: ValueOf<typeof TRANSITIONS>, startOffset?: number, endOffset?: number) => {
    from: {};
    to: {};
};
declare const getAnimationTransition: (transition: ValueOf<typeof TRANSITIONS>, to?: boolean, from?: boolean) => dynamic;

export { ALERT, AVATAR, CHECKBOX, COLORTHEME, Countries, DATATYPE, DIALOG, DIALOG_ACTION_POSITION, DRAWER_SIDE, FILTER, FORMVALIDATION, FORMVALIDATION_STYLE, ORIGIN, OriginType, PACKAGE_NAME, PLACEMENTS, POSITION, PROGRESS, Position, RADIO, SHEET, SHEET_ACTION_POSITION, SKELETON, SLIDER, SORT, Status, TRANSITIONS, TRANSITION_CURVES, Variant, VERSION as __ZUZJS_UI_VERSION, animationTransition, buildClassString, buildScrollScenesModel, buildWithStyles, cleanProps, configureZuzJIT, css, flushServerStyles, getAnimationCurve, getAnimationTransition, getServerStyleTag, getServerStyles, getZuzMap, isZuzJITEnabled, resetZuzJIT, resolveDynamicToken, setZuzMap, splitAtoms };
export type { AnimationTransition, Appearance, BoxProps, Country, DialogController, DrawerController, FormInputs, FormValidation, LayerHandler, Placement, Props, ScrollEntryConfig, ScrollSceneConfig, ScrollScenesConfig, ScrollScenesModel, ScrollTrackConfig, ScrollTrackKeyframe, Skeleton, ValueOf, WithFormValidation, ZuzCommonValues, ZuzJITConfig, ZuzProps, ZuzStyleString, ZuzTimelineProp, animationProps, cssShortKey, cssShortKeys, dynamic, parallaxEffectProps };
