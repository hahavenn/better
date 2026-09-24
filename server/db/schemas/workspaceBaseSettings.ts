import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { workspacesTable } from "./workspaces.js";

export const workspaceBaseSettingsTable = sqliteTable(
  "workspace_base_settings",
  {
    /**
     * Relative workspace unique identifier in uuid v4 format.
     *
     * Settings are created together with the workspace and removed
     * with it (ON DELETE CASCADE)
     */
    workspaceId: text()
      .primaryKey()
      .unique()
      .references(() => workspacesTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Is workspace pinned to the top of the workspaces list
     */
    pinned: integer({
      mode: "boolean",
    }).notNull(),
  },
);
