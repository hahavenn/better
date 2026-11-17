import type { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

export type DbUserProfile = typeof userProfilesTable.$inferSelect;
