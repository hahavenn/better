import type { NotesValuesCreationResult, NoteValueDataToCreate } from "~~/shared/types/notesValues.js";

import NotesValuesService from "./index.js";
import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

/**
 * Create notes values
 * 
 * @param toCreate notes values to create
 */
export default async function(
  toCreate: NoteValueDataToCreate[]
) {
  const result: NotesValuesCreationResult = {
    success: [],
    failed: []
  }

  for(const n of toCreate) {
    const repoResult = await NotesValuesRepository.create(
      NotesValuesService.prepareToCreate([n])
    )
    
    if(repoResult.error) {
      result.failed.push({ tempId: n.tempId, reason: repoResult.error.message })
    } else {
      result.success.push({ tempId: n.tempId })
    }
  }

  return result
}