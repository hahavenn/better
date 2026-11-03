import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbUser } from "~~/server/types/user.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Delete space and all related data by spaceId
 *
 * @description Owned space data is deleted by foreign-key cascades. Password
 * verification is passed into the repository transaction and invoked only
 * when the locked base settings require it.
 *
 * @param userId - Authenticated owner of the space
 * @param spaceId - Space to delete
 * @param password - Submitted current password, when provided
 */
export default async function (
  userId: DbUser["id"],
  spaceId: DbSpace["id"],
  password?: string,
): Promise<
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
  return await SpacesRepository.deleteById(
    spaceId,
    userId,
    password === undefined
      ? undefined
      : () => UsersService.verifyCurrentPassword(userId, password),
  );
}
