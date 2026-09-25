import z from "zod";

/**
 * `notes` workspace settings. Stored in `workspace_notes_settings` table
 */
const NotesSettingsSchema = z.strictObject({
  /**
   * Does workspace have visible progressbar.
   *
   * @description
   * Progressbar for workspace is calculated by children items' complete state
   */
  progressBar: z.boolean("Workspace progressBar must be boolean"),

  /**
   * Do notes and their values get deleted without a confirmation dialog
   */
  deleteWithoutConfirm: z.boolean(
    "Workspace deleteWithoutConfirm must be boolean",
  ),
});
export default NotesSettingsSchema;
