import { isPostgreSQLError } from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Wrapper for database operations with retry logic on transient PostgreSQL errors.
 *
 * @description
 * Makes 5 attempts with exponential backoff (100, 200, 400, 800, 1600 ms).
 * Retries serialization failures (`40001`) and deadlocks (`40P01`). If all
 * attempts fail, throws the original database error
 * so that the caller's catch block can handle it (e.g. return RETRY error).
 *
 * Other errors are re-thrown immediately without retry.
 *
 * @example
 * ```typescript
 * const result = await withDbRetry(() =>
 *   db.select().from(workspacesTable).where(eq(workspacesTable.id, id))
 * );
 * ```
 */
export default async function withDbRetry<T>(
  operation: () => Promise<T>,
): Promise<T> {
  const MAX_RETRIES = 5;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      // biome-ignore lint/performance/noAwaitInLoops: needed for await
      return await operation();
    } catch (error) {
      const isTransient =
        isPostgreSQLError(error) &&
        [
          "40001",
          "40P01",
        ].includes(error.cause.code);

      if (!isTransient || attempt === MAX_RETRIES - 1) {
        throw error;
      }

      const delay = 2 ** attempt * 100;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // Unreachable, but needed for TypeScript
  throw CustomError.create({
    code: CustomError.codes.RETRY,
    message: "Try again later",
  });
}
