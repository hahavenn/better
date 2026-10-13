import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { usersTable } from "./users.js";

export const userSettingsTable = sqliteTable("user_settings", {
  /**
   * User unique identifier in uuid v4 format.
   *
   * Settings are created together with the user and removed with it
   * (ON DELETE CASCADE)
   */
  userId: text()
    .primaryKey()
    .unique()
    .references(() => usersTable.id, {
      onDelete: "cascade",
    }),

  /**
   * Whether visual animations and smooth scrolling are disabled
   */
  animationsDisabled: integer({
    mode: "boolean",
  })
    .default(false)
    .notNull(),

  /**
   * Whether informational toast notifications are shown
   */
  infoToastsEnabled: integer({
    mode: "boolean",
  })
    .default(true)
    .notNull(),

  /**
   * Whether successful-operation toast notifications are shown
   */
  successToastsEnabled: integer({
    mode: "boolean",
  })
    .default(true)
    .notNull(),
});
