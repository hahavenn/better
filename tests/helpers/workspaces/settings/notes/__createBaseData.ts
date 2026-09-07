import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

/**
 * Create base notes workspace settings with default values
 *
 * Defaults:
 * - `progressBar` = `false`
 *
 * @param overrides - optional overrides for default values
 */
export default function (overrides?: Partial<NotesSettings>): NotesSettings {
  return {
    progressBar: false,
    ...overrides,
  };
}
