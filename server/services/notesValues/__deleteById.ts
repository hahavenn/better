import type { DbNoteValue } from "~~/server/types/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

export default async function (id: DbNoteValue["id"]) {
  return await NotesValuesRepository.deleteById(id);
}
