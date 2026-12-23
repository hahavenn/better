import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "./types.js";

/**
 * Types whose creation errors must omit request details.
 */
export const SENSITIVE_CREATION = {
  [SPACE_TYPES.NOTES]: false,
  [SPACE_TYPES.PASSWORDS]: true,
} satisfies Record<SpaceType, boolean>;

/**
 * Types that must start with account-password protection against deletion.
 */
export const REQUIRE_CREATION_PROTECTION = {
  [SPACE_TYPES.NOTES]: false,
  [SPACE_TYPES.PASSWORDS]: true,
} satisfies Record<SpaceType, boolean>;
