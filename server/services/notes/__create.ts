import type { NoteDataToCreate } from "~~/shared/types/notes.js";

import NotesRepository from "~~/server/repositories/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes
 *
 * @param toCreate notes to create
 */
export default async function (toCreate: NoteDataToCreate[]) {
  const preparedToCreate = await __prepareToCreate(toCreate);

  return await NotesRepository.create(preparedToCreate);
}
