import { sql } from "drizzle-orm";
import { logger } from "#imports";

import db from "~~/server/db/index.js";

/**
 * Measure the connected database without blocking storage administration.
 *
 * @description
 * PostgreSQL measures database files, including tables and indexes, independently
 * of the upload filesystem. A read-only transaction owns the local statement
 * timeout and releases its connection on success or failure. This optional
 * statistic never makes an otherwise successful settings operation fail.
 *
 * @return Database size in bytes, or null when unavailable or unsafe to represent
 */
export default async function (): Promise<number | null> {
  try {
    return await db.transaction(
      async (transaction) => {
        await transaction.execute(sql`set local statement_timeout = '2s'`);
        const result = await transaction.execute<{
          /**
           * PostgreSQL bigint text checked for safe numeric conversion below.
           */
          bytes: string;
        }>(sql`select pg_database_size(current_database())::text as bytes`);
        const bytes = Number(result.rows[0]?.bytes);
        return Number.isSafeInteger(bytes) && bytes >= 0 ? bytes : null;
      },
      {
        accessMode: "read only",
      },
    );
  } catch {
    logger("Unable to measure current database size");
    return null;
  }
}
