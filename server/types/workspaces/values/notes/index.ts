import type { notesTable } from "~~/server/db/schemas/notes.ts";
import type { DbNoteValue } from "./values/notesValues.ts";

export type DbNote = typeof notesTable.$inferSelect;

export type DbNoteWithValues = DbNote & {
  values: DbNoteValue[];
};
