import {
  type AnySQLiteColumn,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import { MAX_NOTE_NAME_LENGTH } from "../../../shared/constants/notes";

import { workspacesTable } from "./workspaces";

export const notesTable = sqliteTable("notes", {
  /**
   * Before what note current is must be shown.
   *
   * @description
   *
   * If `null` - goes first
   *
   * @default
   * All new notes are placed before all existing
   */
  afterId: text().references((): AnySQLiteColumn => notesTable.id),

  /**
   * Note unique identifier in uuid v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * Name of note. Can be null - unnamed note
   */
  name: text({
    length: MAX_NOTE_NAME_LENGTH,
  }),

  /**
   * Relative workspace identifier
   */
  workspaceId: text()
    .references((): AnySQLiteColumn => workspacesTable.id)
    .notNull(),
});
