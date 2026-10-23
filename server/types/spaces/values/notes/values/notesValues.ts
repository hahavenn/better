import type { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

export type DbNoteValue = typeof notesValuesTable.$inferSelect;
