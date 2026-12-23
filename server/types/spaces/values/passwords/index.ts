import type { passwordEntriesTable } from "~~/server/db/schemas/passwordEntries.js";
import type { passwordOperationsTable } from "~~/server/db/schemas/passwordOperations.js";
import type { passwordVaultsTable } from "~~/server/db/schemas/passwordVaults.js";

export type DbPasswordVault = typeof passwordVaultsTable.$inferSelect;

export type DbPasswordEntry = typeof passwordEntriesTable.$inferSelect;

export type DbPasswordOperation = typeof passwordOperationsTable.$inferSelect;
