import type { SpaceTypeCapabilities } from "~~/shared/types/spaces/capabilities.js";
import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "./types.js";

/**
 * Supported common operations for every registered space type.
 *
 * @description
 * Every type explicitly declares every capability. Literal values also
 * determine which implementations the owning registries must provide.
 */
export const SPACE_TYPE_CAPABILITIES = {
  [SPACE_TYPES.PASSWORDS]: {
    duplicate: false,
  },
  [SPACE_TYPES.NOTES]: {
    duplicate: true,
  },
} as const satisfies Record<SpaceType, SpaceTypeCapabilities>;
