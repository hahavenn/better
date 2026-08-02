import process from "node:process";
import { drizzle } from "drizzle-orm/libsql";

const db = drizzle(process.env["DB_FILE_NAME"] as string);

export default db;
