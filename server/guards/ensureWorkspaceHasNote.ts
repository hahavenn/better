import { createError } from "#imports";

import NotesService from "../services/notes/index.js";

import type { DbNote } from "../types/notes.js";
import type { DbWorkspace } from "../types/workspaces.js";

/**
 * Ensure noteId exist in workspace with provided workspaceId. Otherwise throw 404
 */
export default async function(
  noteId: DbNote['id'],
  workspaceId: DbWorkspace['id']
) {
  const workspaceIdFromDb = (await NotesService.getById(noteId, ['workspaceId'])).data?.workspaceId
  if(workspaceId !== workspaceIdFromDb) throw createError({
    status: 404,
    message: "Note not found"
  })
}