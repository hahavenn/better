import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { MAX_USERNAME_LENGTH } from "../../../shared/constants/users.js";

//#region usersTable
export const usersTable = sqliteTable("users", {
  /**
   * User id in uuid v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * Username
   */
  username: text({
    length: MAX_USERNAME_LENGTH,
  })
    .unique()
    .notNull(),

  /**
   * User hashed password
   */
  password: text().notNull(),

  /**
   * Version shared by all active user sessions
   */
  sessionVersion: integer().default(1).notNull(),

  /**
   * Time when user was created in UTC format
   */
  createdAt: text().notNull(),
  /**
   * Time when happened last update of user data in UTC format
   */
  updatedAt: text().notNull(),
});
//#endregion usersTable
