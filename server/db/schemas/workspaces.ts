import { index, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";

import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "../../../shared/constants/workspaces/index.js";
import { WORKSPACE_TYPES_TUPLE } from "../../../shared/constants/workspaces/types.js";

import timestamp from "../customTypes/timestamp.js";
import { usersTable } from "./users.js";

//#region workspacesTable
export const workspacesTable = pgTable(
  "workspaces",
  {
    /**
     * Workspace unique identifier in uuid v4 format
     */
    id: uuid().primaryKey(),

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
     * Name of workspace. Can be null (unnamed workspace)
     */
    name: varchar({
      length: MAX_WORKSPACE_NAME,
    }),
    /**
     * Description of workspace. Can be null
     */
    description: varchar({
      length: MAX_WORKSPACE_DESCRIPTION,
    }),

    /**
     * User that owns workspace
     */
    userId: uuid()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      })
      .notNull(),

    /**
     * When workspace was created.
     *
     * Format -> `new Date().toISOString()`
     */
    createdAt: timestamp().notNull(),
    /**
     * When workspace was updated.
     * When creating workspace - same as `createdAt`
     *
     * Format -> `new Date().toISOString()`
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    index("userId").on(table.userId),
  ],
);
//#endregion workspacesTable
