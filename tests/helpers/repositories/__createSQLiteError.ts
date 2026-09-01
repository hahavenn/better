/**
 * Error shaped like `DrizzleQueryError` with `LibsqlError` cause,
 * as expected by `isSQLiteError`
 */
export default function (code: string): Error {
  return Object.assign(new Error("sqlite error"), {
    cause: {
      code,
      name: "SqliteError",
      rawCode: 5,
    },
  });
}
