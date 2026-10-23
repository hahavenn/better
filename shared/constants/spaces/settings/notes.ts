import type { NotesSettings } from "~~/shared/types/spaces/settings/notes.js";

/**
 * Default `notes` space settings
 *
 * @description
 * Applied when a new `notes` space is created without explicit settings
 */
export const DEFAULT_NOTES_SETTINGS: NotesSettings = {
  defaultExpanded: true,
  deleteNoteValuesWithoutConfirm: false,
  deleteNotesWithoutConfirm: false,
  progressBar: false,
};
