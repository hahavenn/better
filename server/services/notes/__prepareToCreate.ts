import { v4 } from "uuid";

import type { DbNote } from "~~/server/types/notes.js";
import type { DbNoteValue } from "~~/server/types/notesValues.js";

import NotesValuesService from "../notesValues/index.js";

/**
 * Prepare notes and values for creation
 *
 * @param toCreate - data to prepare
 * @returns prepared notes and notesValues to create
 */
export default function (
  toCreate: (Omit<DbNote, "id"> & {
    values: Omit<DbNoteValue, "id" | "noteId">[];
  })[],
): {
  notes: DbNote[];
  notesValues: DbNoteValue[];
} {
  // For 'afterId' notes order
  let lastNoteId: string | undefined;

  const notesToInsert: DbNote[] = [];
  const notesValuesToInsert: DbNoteValue[] = [];

  for (const n of toCreate) {
    const noteId = v4();
    lastNoteId ??= noteId;

    notesToInsert.push({
      ...n,
      afterId: n.afterId ?? lastNoteId ?? null,
      id: noteId,
    });

    notesValuesToInsert.push(
      ...NotesValuesService.prepareToCreate(
        n.values.map((v) => ({
          ...v,
          noteId,
        })),
      ),
    );
  }

  return {
    notes: notesToInsert,
    notesValues: notesValuesToInsert,
  };
}
