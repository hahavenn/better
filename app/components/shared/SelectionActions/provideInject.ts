import type { InjectionKey } from "vue";

import type { SelectionActionsDeleteActionRegistration } from "./types.js";

/**
 * Registration API supplied by the nearest keyboard-shortcut owner
 */
export const SelectionActionsDeleteActionRegistrationKey = Symbol(
  "SelectionActionsDeleteActionRegistrationKey",
) as InjectionKey<SelectionActionsDeleteActionRegistration>;
