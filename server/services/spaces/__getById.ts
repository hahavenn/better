import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import SpacesRepository from "~~/server/repositories/spaces/index.js";

export default async function (
  spaceId: DbSpace["id"],
  toReturn?: Parameters<typeof SpacesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbSpace> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? SpacesRepository.getById(spaceId, toReturn)
    : SpacesRepository.getById(spaceId));
}
