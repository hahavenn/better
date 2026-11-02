import type { InjectionKey } from "vue";

import type { ActiveSpaceDeleteActionRegistration } from "./types.js";

/**
 * Registration API for feature-owned handlers of the active space's global
 * Delete shortcut.
 */
export const ActiveSpaceDeleteActionRegistrationKey = Symbol(
  "ActiveSpaceDeleteActionRegistrationKey",
) as InjectionKey<ActiveSpaceDeleteActionRegistration>;
