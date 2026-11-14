import { inArray } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";

/**
 * Resolve live Notes reservations inside a generic cleanup transaction.
 *
 * @param tx - Cleanup transaction
 * @param ids - Candidate uploads
 *
 * @return Referenced upload UUIDs
 */
export default async function (tx: Transaction, ids: string[]) {
  if (ids.length === 0) {
    return [];
  }
  const rows = await tx
    .select({
      id: noteFileUploadsTable.uploadId,
    })
    .from(noteFileUploadsTable)
    .where(inArray(noteFileUploadsTable.uploadId, ids));
  return rows.map((row) => row.id);
}
