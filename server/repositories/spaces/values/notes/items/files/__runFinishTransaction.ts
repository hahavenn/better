import { and, eq } from "drizzle-orm";

import type { DbFileUpload } from "~~/server/types/files.js";
import type { Transaction } from "~~/server/types/transaction.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import getItemType from "~~/shared/helpers/files/getItemType.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

/**
 * Attach a verified original within the generic publication transaction.
 *
 * @description
 * Replacements update only the file, derived type and update timestamp after
 * locking and comparing the expected original. Item identity, content, state
 * and ordering stay intact; a failure rolls back original publication too.
 *
 * @param tx - Generic file publication transaction
 * @param upload - Owned generic upload and immutable metadata
 */
export default async function (tx: Transaction, upload: DbFileUpload) {
  const [destination] = await tx
    .select({
      binding: noteFileUploadsTable,
      spaceId: notesTable.spaceId,
      userId: spacesTable.userId,
    })
    .from(noteFileUploadsTable)
    .innerJoin(notesTable, eq(notesTable.id, noteFileUploadsTable.noteId))
    .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
    .where(eq(noteFileUploadsTable.uploadId, upload.id))
    .for("update", {
      of: notesTable,
    });
  if (!destination || destination.userId !== upload.userId) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Note upload not found",
    });
  }
  if (destination.binding.itemId) {
    return;
  }
  const now = new Date().toISOString();
  const itemId = destination.binding.replaceItemId ?? upload.id;
  if (destination.binding.replaceItemId) {
    const [item] = await tx
      .select()
      .from(noteItemsTable)
      .where(
        and(
          eq(noteItemsTable.id, itemId),
          eq(noteItemsTable.noteId, destination.binding.noteId),
        ),
      )
      .for("update");
    if (!item?.fileId) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Attachment not found",
      });
    }
    if (item.fileId !== destination.binding.expectedFileId) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Attachment changed before replacement",
      });
    }
    await tx
      .update(noteItemsTable)
      .set({
        type: getItemType(upload.mime),
        fileId: upload.id,
        updatedAt: now,
      })
      .where(eq(noteItemsTable.id, itemId));
  } else {
    await tx.insert(noteItemsTable).values({
      id: upload.id,
      type: getItemType(upload.mime),
      value: "",
      complete: false,
      fileId: upload.id,
      noteId: destination.binding.noteId,
      createdAt: destination.binding.createdAt,
      updatedAt: now,
    });
  }
  await tx
    .update(noteFileUploadsTable)
    .set({
      itemId,
      updatedAt: now,
    })
    .where(eq(noteFileUploadsTable.uploadId, upload.id));
  await tx
    .update(notesTable)
    .set({
      updatedAt: now,
    })
    .where(eq(notesTable.id, destination.binding.noteId));
  await tx
    .update(spacesTable)
    .set({
      updatedAt: now,
    })
    .where(eq(spacesTable.id, destination.spaceId));
}
