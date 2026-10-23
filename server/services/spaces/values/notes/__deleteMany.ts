import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";

/**
 * Delete selected notes or every note in a space atomically.
 *
 * @param spaceId - Space whose notes may be deleted
 * @param noteIds - Unique note ids to delete, or `null` to delete every note
 */
export default async function (
  spaceId: DbSpace["id"],
  noteIds: readonly DbNote["id"][] | null,
) {
  const updatedAt = new Date().toISOString();

  return await NotesRepository.deleteMany(spaceId, noteIds, (tx) =>
    SpacesRepository.runTouchByIdTransaction(tx, spaceId, updatedAt),
  );
}
