import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { NoteValueDataToUpdate } from "~~/shared/types/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

export default async function (
  noteId: DbNoteValue["id"],
  toUpdate: NoteValueDataToUpdate,
) {
  return await NotesValuesRepository.updateById(noteId, toUpdate);
}
