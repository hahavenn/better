import process from "node:process";
import type { Logger } from "drizzle-orm/logger";

/**
 * Select development SQL tracing without exposing parameter values.
 *
 * @param development - Whether Nitro is running in development mode
 * @param setting - Explicit deployment opt-in from BETTER_DB_LOGGING
 * @return Drizzle logger or false to disable tracing
 */
export default function (
  development: boolean,
  setting: string | undefined,
): Logger | false {
  if (!development || setting !== "true") {
    return false;
  }

  return {
    /**
     * Print the SQL template and ignore Drizzle's bound parameters.
     *
     * @param query - SQL statement supplied by Drizzle
     */
    logQuery(query: string) {
      process.stdout.write(`[Drizzle] ${query}\n`);
    },
  };
}
