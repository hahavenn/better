import type { RepositoryResult } from "~~/server/types/repository.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Keep domain capacity failures independent of their HTTP or background caller.
 *
 * @template T - Operation value
 * @param operation - Capacity operation whose resources settle before returning
 * @return Standard application result without raw persistence diagnostics
 */
export default async function <T>(
  operation: () => Promise<T>,
): RepositoryResult<T> {
  try {
    return {
      data: await operation(),
    };
  } catch (error) {
    return {
      error:
        storageError(error) ??
        (CustomError.check(error)
          ? error
          : CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Storage operation failed",
            })),
    };
  }
}
