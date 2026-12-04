import { BoxProps, ValueOf } from "../../types";
import { Variant } from "../../types/enums";

export type NetworkManagerProps = BoxProps & {
    variant?: ValueOf<typeof Variant>,
    offlineMessage?: string,
    onlineMessage?: string,
}

export type NetworkManagerprops = NetworkManagerProps;