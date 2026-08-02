import type { DbNote } from "~~/server/types/notes.js";
import type { NoteDataToUpdate } from "~~/shared/types/notes.js";

import NotesRepository from "~~/server/repositories/notes/index.js";

export default async function (
  noteId: DbNote["id"],
  toUpdate: NoteDataToUpdate,
) {
  return await NotesRepository.updateById(noteId, toUpdate);
}
