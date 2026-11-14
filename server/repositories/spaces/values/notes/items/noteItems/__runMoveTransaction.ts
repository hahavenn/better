import { eq } from "drizzle-orm";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import __selectWithFiles from "./__selectWithFiles.js";

/**
 * Move a note item within an existing transaction.
 *
 * @param tx - Transaction to use
 * @param id - Note item id
 * @param targetNoteId - Destination note id
 * @param complete - Completion state allowed by the destination note
 * @param updatedAt - Operation timestamp
 *
 * @return Updated value or `undefined` when it disappeared concurrently
 */
export default async function (
  tx: Transaction,
  id: DbNoteItem["id"],
  targetNoteId: DbNoteItem["noteId"],
  complete: DbNoteItem["complete"],
  updatedAt: DbNoteItem["updatedAt"],
): Promise<NoteItemBase | undefined> {
  const [updated] = await tx
    .update(noteItemsTable)
    .set({
      complete,
      noteId: targetNoteId,
      updatedAt,
    })
    .where(eq(noteItemsTable.id, id))
    .returning();

  if (!updated) {
    return undefined;
  }
  await tx
    .update(noteFileUploadsTable)
    .set({
      noteId: targetNoteId,
      updatedAt,
    })
    .where(eq(noteFileUploadsTable.replaceItemId, id));
  const [item] = await __selectWithFiles(tx, eq(noteItemsTable.id, updated.id));
  return item;
}
