import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import { AVATAR_STORAGE_NAMESPACE } from "~~/server/constants/avatars.js";

import storage from "~~/server/utils/files/attachments/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UserProfilesRepository from "~~/server/repositories/userProfiles/index.js";

/**
 * Collect old versions and bytes left by failed or account-deleted profiles.
 *
 * @return Completion or an infrastructure error; lookup failures retain bytes.
 */
export default async function (): RepositoryResult<null> {
  try {
    await storage.collect(AVATAR_STORAGE_NAMESPACE, async (ids) => {
      const result = await UserProfilesRepository.knownAvatars(ids);
      if (result.error) {
        throw result.error;
      }
      return result.data;
    });
    return {
      data: null,
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }
    logger("Avatar cleanup failed");
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Avatar cleanup failed",
      }),
    };
  }
}
