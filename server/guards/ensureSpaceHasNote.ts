import { createError } from "#imports";

import type { DbSpace } from "~~/server/types/spaces";
import type { DbNote } from "~~/server/types/spaces/values/notes";

import NotesService from "~~/server/services/spaces/values/notes";

/**
 * Ensure noteId exist in space with provided spaceId. Otherwise throw 404
 */
export default async function (noteId: DbNote["id"], spaceId: DbSpace["id"]) {
  const spaceIdFromDb = (
    await NotesService.getById(noteId, [
      "spaceId",
    ])
  ).data?.spaceId;
  if (spaceId !== spaceIdFromDb) {
    throw createError({
      status: 404,
      statusText: "Note not found",
    });
  }
}
