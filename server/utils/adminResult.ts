import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Keep persistence and filesystem diagnostics out of administrative responses.
 *
 * @template T - Successful operation result
 * @param operation - Work performed after authorization
 * @return Safe domain result
 */
export default async function <T>(
  operation: () => Promise<T>,
): RepositoryResult<T> {
  try {
    return {
      data: await operation(),
    };
  } catch (error) {
    const known =
      storageError(error) ?? (CustomError.check(error) ? error : null);
    if (known) {
      return {
        error: known,
      };
    }
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "File unavailable",
        }),
      };
    }
    logger("Administration operation failed");
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Administration operation failed",
      }),
    };
  }
}
