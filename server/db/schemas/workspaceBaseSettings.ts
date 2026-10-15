import { boolean, pgTable, uuid } from "drizzle-orm/pg-core";

import { workspacesTable } from "./workspaces.js";

export const workspaceBaseSettingsTable = pgTable("workspace_base_settings", {
  /**
   * Relative workspace unique identifier in uuid v4 format.
   *
   * Settings are created together with the workspace and removed
   * with it (ON DELETE CASCADE)
   */
  workspaceId: uuid()
    .primaryKey()
    .references(() => workspacesTable.id, {
      onDelete: "cascade",
    }),

  /**
   * Is workspace pinned to the top of the workspaces list
   */
  pinned: boolean().notNull(),
});
