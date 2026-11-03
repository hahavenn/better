import { boolean, pgTable, uuid } from "drizzle-orm/pg-core";

import { spacesTable } from "./spaces.js";

export const spaceBaseSettingsTable = pgTable("space_base_settings", {
  /**
   * Relative space unique identifier in uuid v4 format.
   *
   * Settings are created together with the space and removed
   * with it (ON DELETE CASCADE)
   */
  spaceId: uuid()
    .primaryKey()
    .references(() => spacesTable.id, {
      onDelete: "cascade",
    }),

  /**
   * Whether deleting the space requires the owner's current password
   */
  deleteRequiresPassword: boolean().default(false).notNull(),
  /**
   * Is space pinned to the top of the spaces list
   */
  pinned: boolean().notNull(),
});
