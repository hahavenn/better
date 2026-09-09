import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

import { DEFAULT_NOTES_SETTINGS } from "~~/shared/constants/workspaces/settings/notes.js";

/**
 * Create base notes workspace settings with default values
 *
 * @description
 * Defaults come from the shared `DEFAULT_NOTES_SETTINGS` constant
 *
 * @param overrides - optional overrides for default values
 */
export default function (overrides?: Partial<NotesSettings>): NotesSettings {
  return {
    ...DEFAULT_NOTES_SETTINGS,
    ...overrides,
  };
}
