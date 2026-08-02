import type { DbNote } from "~~/server/types/notes.js";

import NotesRepository from "~~/server/repositories/notes/index.js";

export default async function (noteId: DbNote["id"]) {
  return await NotesRepository.deleteById(noteId);
}
