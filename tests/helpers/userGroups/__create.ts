import { groupsTable } from "~~/server/db/schemas/groups.js";

import db from "~~/server/db/index.js";
/**
 * Create an independent test group using the database's UUID default.
 *
 * @param name - Display name, unrelated to authorization
 * @return Created group
 */
export default async function (name: string) {
  const [group] = await db
    .insert(groupsTable)
    .values({
      name,
    })
    .returning();
  if (!group) {
    throw new Error("Test group creation failed");
  }
  return group;
}
