import type { spaceNotesSettingsTable } from "~~/server/db/schemas/spaceNotesSettings.js";

export type DbNotesSettings = typeof spaceNotesSettingsTable.$inferSelect;
