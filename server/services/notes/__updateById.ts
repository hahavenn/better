import NotesRepository from "~~/server/repositories/notes/index.js";

import type { DbNote } from "~~/server/types/notes.js";
import type { NoteDataToUpdate } from "~~/shared/types/notes.js";

export default async function(
  noteId: DbNote['id'],
  toUpdate: NoteDataToUpdate
) {
  return await NotesRepository.updateById(noteId, toUpdate)
}