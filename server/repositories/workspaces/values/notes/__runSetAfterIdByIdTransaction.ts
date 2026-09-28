import { eq } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

/**
 * Set the note's `afterId` by id - also sets `updatedAt` to the given value
 *
 * @description
 * Used for re-linking a note into an `afterId` chain within the same
 * transaction as the triggering operation (e.g. placing a duplicated note
 * before its original)
 *
 * @param tx - transaction to run the update in
 * @param id - id of the note to update
 * @param afterId - new `afterId` value (the preceding note in the chain, `null` for the list head)
 * @param updatedAt - value to set as `updatedAt`
 */
export default async function (
  tx: Transaction,
  id: DbNote["id"],
  afterId: DbNote["afterId"],
  updatedAt: DbNote["updatedAt"],
): Promise<void> {
  await tx
    .update(notesTable)
    .set({
      afterId,
      updatedAt,
    })
    .where(eq(notesTable.id, id));
}
