import type { notesTable } from "../db/schemas/notes.js";
import type { DbNoteValue } from "./notesValues.js";

export type DbNote = typeof notesTable.$inferSelect;

export type DbNoteWithValues = DbNote & {
  values: DbNoteValue[];
};
