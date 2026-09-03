import type { InjectionKey } from "vue";

import type { UiSelectProps } from "./types";

export const UiSelectSizeKey = Symbol("UiSelectSizeKey") as InjectionKey<
  UiSelectProps["size"]
>;
