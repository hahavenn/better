import { eq } from "drizzle-orm";

import type { DbUser } from "~~/server/types/user.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Get user by username from database
 *
 * @throws error if provided username is undefined
 * @throws error if no user found
 */
export default async function (username: DbUser["username"]): Promise<DbUser> {
  if (!username) {
    throw new Error("Username not provided");
  }

  const usersDb = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));

  const user = usersDb[0];
  if (!user) {
    throw new Error("User not found");
  }

  return user;
}
