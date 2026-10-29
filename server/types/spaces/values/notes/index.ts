import type { notesTable } from "~~/server/db/schemas/notes.ts";
import type { NoteDataToSetChecklistMany } from "~~/shared/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "./items/noteItems.ts";

export type DbNote = typeof notesTable.$inferSelect;

export type DbNoteWithItems = DbNote & {
  items: DbNoteItem[];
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
