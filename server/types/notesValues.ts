import type { notesValuesTable } from "../db/schemas/notesValues.js";

export type DbNoteValue = typeof notesValuesTable.$inferSelect;
