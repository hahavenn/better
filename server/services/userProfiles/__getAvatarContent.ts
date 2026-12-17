import type { FileHandle } from "node:fs/promises";
import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserAvatar } from "~~/shared/types/profile.js";

import { AVATAR_STORAGE_NAMESPACE } from "~~/server/constants/avatars.js";

import storage from "~~/server/utils/files/attachments/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import __getAvatar from "./__getAvatar.js";

/**
 * Authorize the current photo before opening its privately stored bytes.
 *
 * @param userId - Authenticated owner.
 * @param id - Requested immutable version.
 * @return Owned handle and metadata; the HTTP consumer releases the handle.
 */
export default async function (
  userId: string,
  id: string,
): RepositoryResult<{
  handle: FileHandle;
  avatar: UserAvatar;
}> {
  const result = await __getAvatar(userId);
  if (result.error) {
    return result;
  }
  const avatar = result.data;
  if (!avatar || avatar.id !== id) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Avatar not found",
      }),
    };
  }
  try {
    return {
      data: {
        avatar,
        handle: await storage.open(
          AVATAR_STORAGE_NAMESPACE,
          id,
          id,
          avatar.size,
        ),
      },
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Avatar not found",
        }),
      };
    }
    logger("Avatar read failed");
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Unable to read avatar",
      }),
    };
  }
}
