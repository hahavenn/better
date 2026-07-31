import NotesRepository from "~~/server/repositories/notes/index.js";

import type { DbNote } from "~~/server/types/notes.js";

export default async function(
  noteId: DbNote['id'],
  toReturn?: Parameters<typeof NotesRepository.getById>[1]
) {
  return await (
    toReturn
      ? NotesRepository.getById(noteId, toReturn)
      : NotesRepository.getById(noteId)
  )
}