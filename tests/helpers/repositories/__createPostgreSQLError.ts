/**
 * Error shaped like `DrizzleQueryError` with a `node-postgres` cause,
 * as expected by `isPostgreSQLError`
 *
 * @param code - PostgreSQL SQLSTATE code
 * @return Mocked Drizzle query error
 */
export default function (code: string): Error {
  return Object.assign(new Error("PostgreSQL error"), {
    cause: {
      code,
      name: "error",
      severity: "ERROR",
    },
  });
}
