import { sql } from "drizzle-orm";

import adminResult from "~~/server/utils/adminResult.js";

import db from "~~/server/db/index.js";

/**
 * Read the connected PostgreSQL server version.
 *
 * @return PostgreSQL server_version setting or an empty string for no rows
 */
export default function () {
  return adminResult(async () => {
    const result = await db.execute<{
      server_version: string;
    }>(sql`SHOW server_version`);
    return result.rows[0]?.server_version ?? "";
  });
}
