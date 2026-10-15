type PostgreSQLResultError = {
  readonly cause: {
    readonly code: string;
    readonly name: string;
    readonly severity: string;
  };
};

/**
 * Checks if provided error is a PostgreSQL query error
 *
 * @description
 * Recognizes `DrizzleQueryError` values whose cause is a `node-postgres`
 * database error with a SQLSTATE code.
 *
 * @param error - Error to check for the PostgreSQL error shape
 * @return Whether the error contains a PostgreSQL cause
 *
 * @example
 * ```typescript
 * try {
 *   // ...some code that throw error
 * } catch (error) {
 *   if(isPostgreSQLError(error)) {
 *     // now error is typed as PostgreSQL error
 *     console.log(error.cause.code);
 *   }
 * }
 * ```
 */
export default function isPostgreSQLError(
  error: unknown,
): error is PostgreSQLResultError {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const e = error as Record<string, unknown>;
  const cause = e["cause"] as Record<string, unknown> | undefined;

  if (typeof cause !== "object" || cause === null) {
    return false;
  }

  return [
    "code" in cause && typeof cause["code"] === "string",
    "name" in cause && typeof cause["name"] === "string",
    "severity" in cause && typeof cause["severity"] === "string",
  ].every((condition) => condition === true);
}
