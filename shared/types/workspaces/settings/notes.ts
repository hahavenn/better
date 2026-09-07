import type z from "zod";

import type NotesSettingsSchema from "~~/shared/schemas/workspaces/settings/notes/_.js";

/**
 * `notes` workspace settings
 */
export type NotesSettings = z.output<typeof NotesSettingsSchema>;
