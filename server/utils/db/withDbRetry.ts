import { isSQLiteError } from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Wrapper for database operations with retry logic on SQLITE_BUSY errors.
 *
 * @description
 * Makes 5 attempts with exponential backoff (100, 200, 400, 800, 1600 ms).
 * If all attempts fail — throws the original SQLITE_BUSY error
 * so that the caller's catch block can handle it (e.g. return RETRY error).
 *
 * If the error is not SQLITE_BUSY — re-throws immediately without retry.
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
      const isBusy = isSQLiteError(error) && error.cause.code === "SQLITE_BUSY";

      if (!isBusy || attempt === MAX_RETRIES - 1) {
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
