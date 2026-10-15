import { integer, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";

import { MAX_USERNAME_LENGTH } from "../../../shared/constants/users.js";

import timestamp from "../customTypes/timestamp.js";

//#region usersTable
export const usersTable = pgTable("users", {
  /**
   * User id in uuid v4 format
   */
  id: uuid().primaryKey(),

  /**
   * Username
   */
  username: varchar({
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
  createdAt: timestamp().notNull(),
  /**
   * Time when happened last update of user data in UTC format
   */
  updatedAt: timestamp().notNull(),
});
//#endregion usersTable
