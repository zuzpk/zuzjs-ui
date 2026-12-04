import { ReactNode } from "react";
import { ValueOf } from "../../types";
import { Position } from "../../types/enums";
import { ButtonProps } from "../Button/types";
import SVGIcons from "../svgicons";

export type FabPosition = "bottomright" | "bottomleft" | "topright" | "topleft";

export type FabProps = Omit<ButtonProps, `icon`> & {
    icon?: ReactNode | string | keyof typeof SVGIcons,
    position?: FabPosition | ValueOf<typeof Position>
}