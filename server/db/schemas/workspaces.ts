import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
  WORKSPACE_TYPES_TUPLE,
} from "../../../shared/constants/workspaces";

import { usersTable } from "./users";

export const workspacesTable = sqliteTable(
  "workspaces",
  {
    /**
     * Before what workspace current is must be shown.
     *
     * If `null` - going first
     *
     * @default
     * All new workspaces are placed before all existing
     */
    afterId: text().references((): AnySQLiteColumn => workspacesTable.id),

    /**
     * When workspace was created.
     *
     * Format -> `new Date().toISOString()`
     */
    createdAt: text().notNull(),

    /**
     * Description of workspace. Can be null
     */
    description: text({
      length: MAX_WORKSPACE_DESCRIPTION,
    }),

    /**
     * Workspace unique identifier in uuid v4 format
     */
    id: text().primaryKey().unique(),

    /**
     * Name of workspace. Can be null (unnamed workspace)
     */
    name: text({
      length: MAX_WORKSPACE_NAME,
    }),

    /**
     * Does workspace have visible progressbar.
     *
     * @description
     * Progressbar for workspace is calculated by children items' complete state
     */
    progressBar: integer({
      mode: "boolean",
    }).notNull(),

    /**
     * Workspace type. By workspace type we reference
     * tables, that contains entities for workspaces.
     *
     * Types and referenced tables:
     * - `notes` -> `server/db/schemas/notes.ts`
     */
    type: text({
      enum: WORKSPACE_TYPES_TUPLE,
    }).notNull(),

    /**
     * When workspace was updated.
     * When creating workspace - same as `createdAt`
     *
     * Format -> `new Date().toISOString()`
     */
    updatedAt: text().notNull(),

    /**
     * User that owns workspace
     */
    userId: text()
      .references(() => usersTable.id)
      .notNull(),
  },
  (table) => [
    index("userId").on(table.userId),
  ],
);
