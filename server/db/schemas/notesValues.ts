import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { NOTES_VALUES_TUPLE } from "../../../shared/constants/workspaces/values/notes/values/notesValues.js";

import { notesTable } from "./notes.js";

export const notesValuesTable = sqliteTable("notesValues", {
  /**
   * Note value unique identifier in uuid v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * Type of note
   */
  type: text({
    enum: NOTES_VALUES_TUPLE,
  }).notNull(),
  /**
   * Value of note. It can be plain string or filename.
   * For definition - use `type` property
   */
  value: text().notNull(),

  /**
   * Can note be complete.
   * If yes - add complete state.
   */
  canBeComplete: integer({
    mode: "boolean",
  }).notNull(),
  /**
   * Is note value completed
   *
   * @default `false` if cannot be complete (`canBeComplete === false`)
   */
  complete: integer({
    mode: "boolean",
  }).notNull(),

  /**
   * Relative note
   */
  noteId: text()
    .references(() => notesTable.id)
    .notNull(),
});
