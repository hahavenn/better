import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";

const DB_NAME_REGEX = /^[a-zA-Z0-9_-]+$/u;

//#region rmDB
/**
 * Removes a SQLite database file from the project root.
 *
 * @description Pass the database name without the `.db` extension. Only letters, numbers, underscores, and hyphens are accepted.
 *
 * @example
 * ```
 * ts-node scripts/dev/rmDB.ts test
 * ```
 */
const dbName = process.argv[2];

if (!(dbName && DB_NAME_REGEX.test(dbName))) {
  throw new TypeError(
    "Pass a database name containing only letters, numbers, underscores, or hyphens.",
  );
}

const rmPath = resolve(process.cwd(), `${dbName}.db`);

try {
  await rm(rmPath);
} catch (error) {
  if (!(error instanceof Error && "code" in error) || error.code !== "ENOENT") {
    throw error;
  }

  console.info(`Database file does not exist: ${rmPath}`);
}
//#endregion rmDB
