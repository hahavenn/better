import { logger } from "#imports";

import withDbRetry from "~~/server/utils/db/withDbRetry.js";
import storageError from "~~/server/utils/errors/storageError.js";
import isPostgreSQLError from "~~/server/utils/typeGuards/isPostgreSQLError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Map storage-policy persistence failures without exposing queries or input.
 *
 * @template T - Query result
 * @param operation - Repository-owned database operation
 * @return Query result or a safe infrastructure failure
 */
export default async function <T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await withDbRetry(operation);
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      throw capacityError;
    }
    const retryable =
      isPostgreSQLError(error) &&
      [
        "40001",
        "40P01",
      ].includes(error.cause.code);
    logger(
      isPostgreSQLError(error)
        ? error.cause.code
        : "Storage policy query failed",
    );
    throw CustomError.create({
      code: retryable ? CustomError.codes.RETRY : CustomError.codes.FATAL,
      message: "Unable to access storage policy",
    });
  }
}
