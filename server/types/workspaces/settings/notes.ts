import type { NotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

export type DbNotesSettings = typeof NotesSettingsTable.$inferSelect;
