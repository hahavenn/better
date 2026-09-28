import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

/**
 * Default `notes` workspace settings
 *
 * @description
 * Applied when a new `notes` workspace is created without explicit settings
 */
export const DEFAULT_NOTES_SETTINGS: NotesSettings = {
  progressBar: false,
  defaultExpanded: true,
  deleteWithoutConfirm: false,
};
