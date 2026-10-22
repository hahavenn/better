import type { notesTable } from "~~/server/db/schemas/notes.ts";
import type { NoteDataToSetChecklistMany } from "~~/shared/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "./values/notesValues.ts";

export type DbNote = typeof notesTable.$inferSelect;

export type DbNoteWithValues = DbNote & {
  values: DbNoteValue[];
};

export type NoteChecklistUpdateMode =
  | {
      enabled: boolean;
      type: "all";
    }
  | {
      type: "selected";
      updates: NoteDataToSetChecklistMany;
    };
