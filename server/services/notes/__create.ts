import NotesRepository from "~~/server/repositories/notes/index.js";

import type { NoteDataToCreate, NotesCreationResult } from "~~/shared/types/notes.js";

import NotesService from "./index.js";

/**
 * Create notes
 * 
 * @param toCreate notes to create
 */
export default async function(
  toCreate: NoteDataToCreate[]
) {
  const result: NotesCreationResult = {
    success: [],
    failed: []
  }

  for(const n of toCreate) {
    const repoResult = await NotesRepository.create(
      NotesService.prepareToCreate([n])
    )
    
    if(repoResult.error) {
      result.failed.push({ tempId: n.tempId, reason: repoResult.error.message })
    } else {
      result.success.push({ tempId: n.tempId })
    }
  }

  return result
}