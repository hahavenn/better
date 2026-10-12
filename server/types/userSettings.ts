import type { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

export type DbUserSettings = typeof userSettingsTable.$inferSelect;
