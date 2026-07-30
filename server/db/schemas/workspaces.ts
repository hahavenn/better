import { index, integer, sqliteTable, text, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

import { usersTable } from "./users";

import { MAX_WORKSPACE_NAME, MAX_WORKSPACE_DESCRIPTION, WORKSPACE_TYPES_TUPLE } from "../../../shared/constants/workspaces";

export const workspacesTable = sqliteTable("workspaces", {
  /**
   * Workspace unique identifier in uuid v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * User that owns workspace
   */
  userId: text().references(() => usersTable.id).notNull(),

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
   * Workspace type. By workspace type we reference
   * tables, that contains entities for workspaces.
   * 
   * Types and referenced tables:
   * - `notes` -> `server/db/schemas/notes.ts`
   */
  type: text({ enum: WORKSPACE_TYPES_TUPLE }).notNull(),

  /**
   * Name of workspace. Can be null (unnamed workspace)
   */
  name: text({ length: MAX_WORKSPACE_NAME }),

  /**
   * Description of workspace. Can be null
   */
  description: text({ length: MAX_WORKSPACE_DESCRIPTION }),

  /**
   * Does workspace have visible progressbar.
   * 
   * @description
   * Progressbar for workspace is calculated by children items' complete state
   */
  progressBar: integer({ mode: "boolean" }).notNull(),

  /**
   * When workspace was created.
   * 
   * Format -> `new Date().toISOString()`
   */
  createdAt: text().notNull(),

  /**
   * When workspace was updated.
   * When creating workspace - same as `createdAt`
   * 
   * Format -> `new Date().toISOString()`
   */
  updatedAt: text().notNull(),
}, (table) => [
  index("userId").on(table.userId)
])