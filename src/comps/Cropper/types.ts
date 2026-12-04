import { CropShape } from "@zuzjs/hooks";
import { BoxProps } from "../../types";

export { CropShape };

export type CropperProps = BoxProps & {
    src: string,
    shape?: CropShape,
    size?: number,
    value?: number
}

export interface CropHandler {
    getCropped: () => string;
    setScale: (scale: number) => void;
}