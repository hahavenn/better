import { createError } from "#imports";

import type { DbNote } from "../types/notes.js";
import type { DbNoteValue } from "../types/notesValues.js";

import NotesValuesService from "../services/notesValues/index.js";

export default async function (
  noteValueId: DbNoteValue["id"],
  noteId: DbNote["id"],
) {
  const noteIdFromDb = (
    await NotesValuesService.getById(noteValueId, [
      "noteId",
    ])
  ).data?.noteId;
  if (noteId !== noteIdFromDb) {
    throw createError({
      status: 404,
      statusText: "NoteValue not found",
    });
  }
}
