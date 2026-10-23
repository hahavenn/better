import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";

import deleteMany from "./__deleteMany.js";

/**
 * Delete note by id with all related note's data
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: there is no request body on delete,
 * so the parent space (and the deleted note) timestamp is the current time
 * (one timestamp per operation)
 *
 * @param noteId - id of note to delete
 * @param spaceId - id of space the note belongs to
 */
export default async function (noteId: DbNote["id"], spaceId: DbSpace["id"]) {
  return await deleteMany(spaceId, [
    noteId,
  ]);
}
