import { sqliteTable, text } from "drizzle-orm/sqlite-core";

import { MAX_LOGIN_LENGTH } from "../../../shared/constants/user/login";
import { MAX_PASSWORD_LENGTH } from "../../../shared/constants/user/password";

export const usersTable = sqliteTable("users", {
  /**
   * User id in uuid v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * User login
   */
  login: text({ length: MAX_LOGIN_LENGTH }).unique().notNull(),

  /**
   * User hashed password
   */
  password: text({ length: MAX_PASSWORD_LENGTH }).notNull(),

  /**
   * Time when happened last update of user data in UTC format
   */
  updatedAt: text().notNull(),
});
