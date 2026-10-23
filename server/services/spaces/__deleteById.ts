import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";

/**
 * Delete space and all related data by spaceId
 *
 * @description Owned space data is deleted by foreign-key cascades.
 */
export default async function (spaceId: DbSpace["id"]): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: {
        success: true;
      };
      error?: never;
    }
> {
  return await SpacesRepository.deleteById(spaceId);
}
