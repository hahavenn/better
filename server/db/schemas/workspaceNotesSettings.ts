import { boolean, pgTable, uuid } from "drizzle-orm/pg-core";

import { workspacesTable } from "./workspaces.js";

export const workspaceNotesSettingsTable = pgTable("workspace_notes_settings", {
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
   * Are notes shown expanded by default
   *
   * @description
   * When true, notes' values accordions start expanded (on tablet and
   * desktop); when false, they start collapsed. Mobile always starts
   * collapsed regardless of this setting
   */
  defaultExpanded: boolean().notNull(),

  /**
   * Does workspace delete note values without a confirmation dialog
   *
   * @description
   * When true, note values are removed right away, skipping their deletion
   * confirmation dialog
   */
  deleteNoteValuesWithoutConfirm: boolean().notNull(),

  /**
   * Does workspace delete notes without a confirmation dialog
   *
   * @description
   * When true, notes are removed right away, skipping their deletion
   * confirmation dialog
   */
  deleteNotesWithoutConfirm: boolean().notNull(),

  /**
   * Does workspace have visible progressbar.
   *
   * @description
   * Progressbar for workspace is calculated by children items' complete state
   */
  progressBar: boolean().notNull(),
});
