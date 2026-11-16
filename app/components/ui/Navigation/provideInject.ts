import type { InjectionKey } from "vue";

import type { UiNavigationContext } from "./types.js";

export const UiNavigationKey: InjectionKey<UiNavigationContext> =
  Symbol("UiNavigation");
export const UiNavigationNestedKey: InjectionKey<boolean> =
  Symbol("UiNavigationNested");
