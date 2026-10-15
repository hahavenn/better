import process from "node:process";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env["DATABASE_URL"],
  max: 10,
});
const db = drizzle({
  client: pool,
});

export { pool };
export default db;
