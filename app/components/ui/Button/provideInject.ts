import type { InjectionKey } from "vue";

import type { UiButtonProps } from "./types";

export const UiButtonSizeKey = Symbol("UiButtonSizeKey") as InjectionKey<
  UiButtonProps["size"]
>;
