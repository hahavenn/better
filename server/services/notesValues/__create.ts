import type { NoteValueDataToCreate } from "~~/shared/types/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes values
 *
 * @param toCreate notes values to create
 */
export default async function (toCreate: NoteValueDataToCreate[]) {
  return await NotesValuesRepository.create(__prepareToCreate(toCreate));
}
