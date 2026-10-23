import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import SpaceIdSchema from "~~/shared/schemas/spaces/_id.js";

/**
 * Validate space id
 *
 * @param spaceId spaceId to validate
 */
export default function (spaceId: unknown): ValidatorResult<SpaceBase["id"]> {
  const parsed = SpaceIdSchema.safeParse(spaceId);

  if (!(parsed.success && parsed.data)) {
    return {
      error: parsed.error?.issues[0]?.message ?? "Incorrect space id",
    };
  }

  return {
    data: parsed.data,
  };
}
