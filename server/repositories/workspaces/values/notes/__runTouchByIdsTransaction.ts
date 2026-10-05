import { inArray } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

/**
 * Touch notes by ids - set `updatedAt` to the given value
 *
 * @description
 * Used for cascading `updatedAt` updates up the hierarchy (note value
 * mutations) within the same transaction as the triggering operation
 *
 * @param tx - transaction to run the update in
 * @param ids - ids of notes to touch
 * @param updatedAt - value to set as `updatedAt`
 */
export default async function (
  tx: Transaction,
  ids: DbNote["id"][],
  updatedAt: DbNote["updatedAt"],
): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  await tx
    .update(notesTable)
    .set({
      updatedAt,
    })
    .where(inArray(notesTable.id, ids));
}
