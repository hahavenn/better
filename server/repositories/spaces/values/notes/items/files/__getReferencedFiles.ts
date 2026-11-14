import { inArray } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

/**
 * Resolve original references inside a generic cleanup transaction.
 *
 * @param tx - Cleanup transaction
 * @param ids - Candidate originals
 *
 * @return Referenced original UUIDs
 */
export default async function (tx: Transaction, ids: string[]) {
  if (ids.length === 0) {
    return [];
  }
  const rows = await tx
    .selectDistinct({
      id: noteItemsTable.fileId,
    })
    .from(noteItemsTable)
    .where(inArray(noteItemsTable.fileId, ids));
  return rows.flatMap((row) =>
    row.id
      ? [
          row.id,
        ]
      : [],
  );
}
