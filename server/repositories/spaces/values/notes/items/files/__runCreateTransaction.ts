import { and, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";

import type { DbFileUpload } from "~~/server/types/files.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteFilesToCreateUploads } from "~~/shared/types/spaces/values/notes/items/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

/**
 * Bind generic reservations to a note in original selection order.
 *
 * @description
 * Replacement reservations lock the existing item, compare its original and
 * reject another unfinished replacement. Repeated reservations retain the
 * same destination and comparison token.
 *
 * @param tx - Generic reservation transaction
 * @param userId - Authenticated owner
 * @param input - Notes-owned destination and selection
 * @param uploads - Generic reservations created or recovered in this
 *   transaction
 */
export default async function (
  tx: Transaction,
  userId: string,
  input: NoteFilesToCreateUploads,
  uploads: DbFileUpload[],
) {
  const [note] = await tx
    .select({
      id: notesTable.id,
    })
    .from(notesTable)
    .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
    .where(
      and(
        eq(notesTable.id, input.noteId),
        eq(spacesTable.id, input.spaceId),
        eq(spacesTable.userId, userId),
      ),
    )
    .for("update", {
      of: notesTable,
    });
  if (!note) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Note upload not found",
    });
  }
  const ids = uploads.map((upload) => upload.id);
  const existing = await tx
    .select()
    .from(noteFileUploadsTable)
    .where(inArray(noteFileUploadsTable.uploadId, ids));
  if (
    existing.some(
      (binding) =>
        binding.noteId !== note.id ||
        binding.replaceItemId !== (input.replacement?.itemId ?? null) ||
        binding.expectedFileId !== (input.replacement?.fileId ?? null),
    ) ||
    uploads.some(
      (upload) =>
        upload.fileId &&
        !existing.some((binding) => binding.uploadId === upload.id),
    )
  ) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Note upload not found",
    });
  }
  if (input.replacement && existing.every((binding) => !binding.itemId)) {
    const [item] = await tx
      .select()
      .from(noteItemsTable)
      .where(
        and(
          eq(noteItemsTable.id, input.replacement.itemId),
          eq(noteItemsTable.noteId, note.id),
        ),
      )
      .for("update");
    if (!item?.fileId) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Attachment not found",
      });
    }
    if (item.fileId !== input.replacement.fileId) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Attachment changed before replacement",
      });
    }
    const [pending] = await tx
      .select({
        id: noteFileUploadsTable.uploadId,
      })
      .from(noteFileUploadsTable)
      .where(
        and(
          eq(noteFileUploadsTable.replaceItemId, item.id),
          isNull(noteFileUploadsTable.itemId),
          notInArray(noteFileUploadsTable.uploadId, ids),
        ),
      );
    if (pending) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Attachment replacement is already pending",
      });
    }
  }
  const [latest] = await tx
    .select({
      latest: sql<
        string | null
      >`greatest((select max("createdAt") from "noteItems" where "noteId" = ${note.id}), (select max("createdAt") from "noteFileUploads" where "noteId" = ${note.id}))`,
    })
    .from(notesTable)
    .where(eq(notesTable.id, note.id));
  const base = Math.max(
    Date.now(),
    latest?.latest ? new Date(latest.latest).getTime() + 1 : 0,
  );
  const now = new Date().toISOString();
  const rows = uploads
    .filter(
      (upload) => !existing.some((binding) => binding.uploadId === upload.id),
    )
    .map((upload, index) => ({
      expectedFileId: input.replacement?.fileId ?? null,
      noteId: note.id,
      replaceItemId: input.replacement?.itemId ?? null,
      uploadId: upload.id,
      createdAt: new Date(base + index).toISOString(),
      updatedAt: new Date(
        Math.max(Date.parse(now), base + index),
      ).toISOString(),
    }));
  if (rows.length > 0) {
    const inserted = await tx
      .insert(noteFileUploadsTable)
      .values(rows)
      .onConflictDoNothing()
      .returning({
        id: noteFileUploadsTable.uploadId,
      });
    if (inserted.length !== rows.length) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Attachment replacement is already pending",
      });
    }
  }
}
