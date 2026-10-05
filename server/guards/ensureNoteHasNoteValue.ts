import { createError } from "#imports";

import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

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
