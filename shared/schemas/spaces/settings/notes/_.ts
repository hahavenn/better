import z from "zod";

/**
 * `notes` space settings. Stored in `space_notes_settings` table
 */
const NotesSettingsSchema = z.strictObject({
  /**
   * Are notes shown expanded by default at every breakpoint
   */
  defaultExpanded: z.boolean("Space defaultExpanded must be boolean"),

  /**
   * Do note items get deleted without a confirmation dialog
   */
  deleteNoteItemsWithoutConfirm: z.boolean(
    "Space deleteNoteItemsWithoutConfirm must be boolean",
  ),

  /**
   * Do notes get deleted without a confirmation dialog
   */
  deleteNotesWithoutConfirm: z.boolean(
    "Space deleteNotesWithoutConfirm must be boolean",
  ),

  /**
   * Does space have visible progressbar.
   *
   * @description
   * Progressbar for space is calculated by children items' complete state
   */
  progressBar: z.boolean("Space progressBar must be boolean"),
});
export default NotesSettingsSchema;
