import { and, asc, eq, inArray } from "drizzle-orm";

import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import __selectWithFiles from "./__selectWithFiles.js";

/**
 * Move a strict selection inside an existing transaction.
 */
export default async function (
  tx: Transaction,
  sourceNoteId: DbNoteItem["noteId"],
  noteItemIds: readonly DbNoteItem["id"][],
  targetNoteId: DbNoteItem["noteId"],
  resetComplete: boolean,
  updatedAt: DbNoteItem["updatedAt"],
): Promise<NoteItemBase[]> {
  const selected = await tx
    .select()
    .from(noteItemsTable)
    .where(
      and(
        eq(noteItemsTable.noteId, sourceNoteId),
        inArray(noteItemsTable.id, noteItemIds),
      ),
    )
    .orderBy(asc(noteItemsTable.createdAt), asc(noteItemsTable.id))
    .for("update");

  if (selected.length !== noteItemIds.length) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Note item not found",
    });
  }

  const updated = await tx
    .update(noteItemsTable)
    .set({
      ...(resetComplete
        ? {
            complete: false,
          }
        : {}),
      noteId: targetNoteId,
      updatedAt,
    })
    .where(
      and(
        eq(noteItemsTable.noteId, sourceNoteId),
        inArray(noteItemsTable.id, noteItemIds),
      ),
    )
    .returning();

  if (updated.length !== selected.length) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Note item not found",
    });
  }

  await tx
    .update(noteFileUploadsTable)
    .set({
      noteId: targetNoteId,
      updatedAt,
    })
    .where(
      inArray(noteFileUploadsTable.replaceItemId, [
        ...noteItemIds,
      ]),
    );

  const fullItems = await __selectWithFiles(
    tx,
    inArray(
      noteItemsTable.id,
      selected.map((item) => item.id),
    ),
  );
  const updatedById = new Map(
    fullItems.map((item) => [
      item.id,
      item,
    ]),
  );
  return selected.map((item) => {
    const movedItem = updatedById.get(item.id);
    if (!movedItem) {
      throw CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      });
    }
    return movedItem;
  });
}
