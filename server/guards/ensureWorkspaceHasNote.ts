import { createError } from "#imports";

import type { DbWorkspace } from "~~/server/types/workspaces/index.ts";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.ts";

import NotesService from "~~/server/services/workspaces/values/notes/index.ts";

/**
 * Ensure noteId exist in workspace with provided workspaceId. Otherwise throw 404
 */
export default async function (
  noteId: DbNote["id"],
  workspaceId: DbWorkspace["id"],
) {
  const workspaceIdFromDb = (
    await NotesService.getById(noteId, [
      "workspaceId",
    ])
  ).data?.workspaceId;
  if (workspaceId !== workspaceIdFromDb) {
    throw createError({
      status: 404,
      statusText: "Note not found",
    });
  }
}
