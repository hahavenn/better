import type { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

export type DbNoteItem = typeof noteItemsTable.$inferSelect;
