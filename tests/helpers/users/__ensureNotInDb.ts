import { eq } from "drizzle-orm";

import type { DbUser } from "~~/server/types/user.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a user with the given username does NOT exist in the database
 */
export default async function (username: DbUser["username"]) {
  const usersDb = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));

  if (usersDb.length > 0) {
    throw new Error("User should not be created");
  }
}
