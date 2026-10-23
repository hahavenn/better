import type z from "zod";

import type NotesSettingsSchema from "~~/shared/schemas/spaces/settings/notes/_.js";

/**
 * `notes` space settings
 */
export type NotesSettings = z.output<typeof NotesSettingsSchema>;
