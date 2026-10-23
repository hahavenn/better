import { boolean, pgTable, uuid } from "drizzle-orm/pg-core";

import { spacesTable } from "./spaces.js";

export const spaceNotesSettingsTable = pgTable("space_notes_settings", {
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
   * Are notes shown expanded by default
   *
   * @description
   * When true, notes' values accordions start expanded (on tablet and
   * desktop); when false, they start collapsed. Mobile always starts
   * collapsed regardless of this setting
   */
  defaultExpanded: boolean().notNull(),

  /**
   * Does space delete note values without a confirmation dialog
   *
   * @description
   * When true, note values are removed right away, skipping their deletion
   * confirmation dialog
   */
  deleteNoteValuesWithoutConfirm: boolean().notNull(),

  /**
   * Does space delete notes without a confirmation dialog
   *
   * @description
   * When true, notes are removed right away, skipping their deletion
   * confirmation dialog
   */
  deleteNotesWithoutConfirm: boolean().notNull(),

  /**
   * Does space have visible progressbar.
   *
   * @description
   * Progressbar for space is calculated by children items' complete state
   */
  progressBar: boolean().notNull(),
});
