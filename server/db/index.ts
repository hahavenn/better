import process from "node:process";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import queryLogger from "./__queryLogger.js";

const pool = new Pool({
  connectionString: process.env["DATABASE_URL"],
  max: 10,
});

/**
 * Enable SQL template tracing only for explicitly opted-in development runs.
 */
const db = drizzle({
  client: pool,
  logger: queryLogger(import.meta.dev, process.env["BETTER_DB_LOGGING"]),
});

export { pool };
export default db;
