import z from "zod";

/**
 * `notes` workspace settings. Stored in `workspace_notes_settings` table
 */
const NotesSettingsSchema = z.strictObject({
  /**
   * Are notes shown expanded by default
   *
   * @description
   * Applies to tablet and desktop; mobile always shows notes collapsed
   */
  defaultExpanded: z.boolean("Workspace defaultExpanded must be boolean"),

  /**
   * Do note values get deleted without a confirmation dialog
   */
  deleteNoteValuesWithoutConfirm: z.boolean(
    "Workspace deleteNoteValuesWithoutConfirm must be boolean",
  ),

  /**
   * Do notes get deleted without a confirmation dialog
   */
  deleteNotesWithoutConfirm: z.boolean(
    "Workspace deleteNotesWithoutConfirm must be boolean",
  ),

  /**
   * Does workspace have visible progressbar.
   *
   * @description
   * Progressbar for workspace is calculated by children items' complete state
   */
  progressBar: z.boolean("Workspace progressBar must be boolean"),
});
export default NotesSettingsSchema;
