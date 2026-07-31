import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

import type { DbNote } from "~~/server/types/notes.js";

export default async function(
  noteId: DbNote['id'],
  toReturn?: Parameters<typeof NotesValuesRepository.getById>[1]
) {
  return await (
    toReturn
      ? NotesValuesRepository.getById(noteId, toReturn)
      : NotesValuesRepository.getById(noteId)
  )
}