import type { DbSpaceWithBaseSettings } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { SpacesGetFilters } from "~~/shared/types/spaces/core.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";

/**
 * Get spaces of related user
 *
 * @description
 * The list carries the base settings of every space (joined by the
 * repository); type-specific settings are not part of the list response -
 * they come only with the full space, so the repository result is
 * returned as is
 *
 * @param userId - id of user those spaces are should be returned
 * @param filters - filters for returning spaces
 */
export default async function (
  userId: DbSpaceWithBaseSettings["userId"],
  filters?: SpacesGetFilters,
): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: DbSpaceWithBaseSettings[];
      error?: never;
    }
> {
  const spacesResult = await SpacesRepository.getWithFilters(userId, filters);
  if (spacesResult.error) {
    return {
      error: spacesResult.error,
    };
  }

  return {
    data: spacesResult.data,
  };
}
