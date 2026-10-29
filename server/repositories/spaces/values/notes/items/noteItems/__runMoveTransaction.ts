import { eq } from "drizzle-orm";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

/**
 * Move a note item within an existing transaction.
 *
 * @param tx - Transaction to use
 * @param id - Note item id
 * @param targetNoteId - Destination note id
 * @param complete - Completion state allowed by the destination note
 * @param updatedAt - Operation timestamp
 * @return Updated value or `undefined` when it disappeared concurrently
 */
export default async function (
  tx: Transaction,
  id: DbNoteItem["id"],
  targetNoteId: DbNoteItem["noteId"],
  complete: DbNoteItem["complete"],
  updatedAt: DbNoteItem["updatedAt"],
): Promise<DbNoteItem | undefined> {
  const [updated] = await tx
    .update(noteItemsTable)
    .set({
      complete,
      noteId: targetNoteId,
      updatedAt,
    })
    .where(eq(noteItemsTable.id, id))
    .returning();

  return updated;
}
