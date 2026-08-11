type SQLiteResultError = {
  readonly cause: {
    readonly code: string;
    readonly rawCode: number;
    readonly name: string;
  };
};

/**
 * Checks if provided error is SQLite error
 *
 * @description
 * Works with both `DrizzleQueryError` (where `cause` is `LibsqlError`)
 * and raw `LibsqlError` (where `cause` is internal `SqliteError`).
 *
 * @param error error to check for SQLite error type
 *
 * @example
 * ```typescript
 * try {
 *   // ...some code that throw error
 * } catch (error) {
 *   if(isSQLiteError(error)) {
 *     // now error is typed as SQLite error
 *     console.log(error.cause.code);
 *   }
 * }
 * ```
 */
export default function isSQLiteError(
  error: unknown,
): error is SQLiteResultError {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const e = error as Record<string, unknown>;
  const cause = e["cause"] as Record<string, unknown> | undefined;

  return [
    cause !== undefined && typeof cause === "object" && cause !== null,
    cause !== undefined && "code" in cause && typeof cause["code"] === "string",
    cause !== undefined &&
      "rawCode" in cause &&
      typeof cause["rawCode"] === "number",
    cause !== undefined && "name" in cause && typeof cause["name"] === "string",
  ].every((condition) => condition === true);
}
