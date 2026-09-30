import type { InjectionKey } from "vue";

import type { UiContainerLoading } from "./types.js";

/**
 * Loading API of the nearest `UiContainer`, used by its descendant components
 * to mark the container as updating (see `useContainerLoading`)
 */
export const UiContainerLoadingKey = Symbol(
  "UiContainerLoadingKey",
) as InjectionKey<UiContainerLoading>;
