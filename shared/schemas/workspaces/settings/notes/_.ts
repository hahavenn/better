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
});
export default NotesSettingsSchema;
