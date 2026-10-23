import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Get type of space with type-checking
 *
 * @param space where to extract `type` property
 *
 * @returns space type as string or `null`
 */
export default function (space: unknown) {
  if (
    typeof space === "object" &&
    space !== null &&
    "type" in space &&
    typeof space.type === "string"
  ) {
    if (!Object.values(SPACE_TYPES).some((t) => t === space.type)) {
      return null;
    }

    return space.type as SpaceType;
  }

  return null;
}
