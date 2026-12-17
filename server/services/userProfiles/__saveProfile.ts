import { Buffer } from "node:buffer";
import { v4 } from "uuid";
import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type {
  UserAvatar,
  UserProfile,
  UserProfileUpdate,
} from "~~/shared/types/profile.js";

import { AVATAR_STORAGE_NAMESPACE } from "~~/server/constants/avatars.js";
import {
  AVATAR_MAX_BYTES,
  AVATAR_MAX_SIDE,
} from "~~/shared/constants/avatars.js";

import storage from "~~/server/utils/files/attachments/index.js";
import FilesUtils from "~~/server/utils/files/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UserProfilesRepository from "~~/server/repositories/userProfiles/index.js";

import StorageService from "~~/server/services/storage/index.js";

import __toProfile from "./__toProfile.js";

/**
 * Publish all profile fields and the prepared photo as one saved version.
 *
 * @param userId - Authenticated owner.
 * @param data - Complete validated fields and avatar operation.
 * @param file - One prepared PNG for replacement; null for keep/remove.
 * @return Complete profile or a safe validation/storage/persistence error.
 */
export default async function (
  userId: string,
  data: UserProfileUpdate,
  file: File | null = null,
): RepositoryResult<UserProfile> {
  const { avatarAction, ...fields } = data;
  let avatar: UserAvatar | null | undefined =
    avatarAction === "remove" ? null : undefined;
  try {
    if (avatarAction === "replace") {
      if (!file || file.size === 0 || file.size > AVATAR_MAX_BYTES) {
        return {
          error: CustomError.create({
            code: CustomError.codes.INVALID,
            message: "Invalid prepared avatar",
          }),
        };
      }
      const dimensions = FilesUtils.pngMetadata(
        Buffer.from(await file.arrayBuffer()),
        AVATAR_MAX_SIDE,
      );
      if (!dimensions || dimensions.width !== dimensions.height) {
        return {
          error: CustomError.create({
            code: CustomError.codes.INVALID,
            message: "Expected a square static PNG up to 1024 pixels",
          }),
        };
      }
      avatar = {
        id: v4(),
        ...dimensions,
        size: file.size,
      };
    } else if (file) {
      return {
        error: CustomError.create({
          code: CustomError.codes.INVALID,
          message: "Unexpected avatar file",
        }),
      };
    }
    const commit = async () => {
      const result = await UserProfilesRepository.updateByUserId(
        userId,
        fields,
        avatar,
      );
      if (result.error) {
        throw result.error;
      }
      return {
        data: __toProfile(result.data),
      };
    };
    if (avatarAction === "replace" && avatar && file) {
      const preparedAvatar = avatar;
      const written = await StorageService.write(
        [
          file.size,
        ],
        () =>
          storage.publish(
            AVATAR_STORAGE_NAMESPACE,
            preparedAvatar.id,
            [
              {
                id: preparedAvatar.id,
                file,
              },
            ],
            commit,
          ),
      );
      return written.error
        ? {
            error: written.error,
          }
        : written.data;
    }
    return await commit();
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }
    logger("Profile avatar publication failed");
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Unable to save profile",
      }),
    };
  }
}
