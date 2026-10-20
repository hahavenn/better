import { eq } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

/**
 * Move a note value within an existing transaction.
 *
 * @param tx - Transaction to use
 * @param id - Note value id
 * @param targetNoteId - Destination note id
 * @param complete - Completion state allowed by the destination note
 * @param updatedAt - Operation timestamp
 * @return Updated value or `undefined` when it disappeared concurrently
 */
export default async function (
  tx: Transaction,
  id: DbNoteValue["id"],
  targetNoteId: DbNoteValue["noteId"],
  complete: DbNoteValue["complete"],
  updatedAt: DbNoteValue["updatedAt"],
): Promise<DbNoteValue | undefined> {
  const [updated] = await tx
    .update(notesValuesTable)
    .set({
      complete,
      noteId: targetNoteId,
      updatedAt,
    })
    .where(eq(notesValuesTable.id, id))
    .returning();

  return updated;
}
