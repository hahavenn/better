import type { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

export type DbNotesSettings = typeof workspaceNotesSettingsTable.$inferSelect;
