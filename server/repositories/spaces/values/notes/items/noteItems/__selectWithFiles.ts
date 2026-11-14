import { asc, eq, getTableColumns, type SQL } from "drizzle-orm";

import type db from "~~/server/db/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

/**
 * Read public items with their current original metadata in one joined query.
 *
 * @param connection - Database or current transaction
 * @param condition - Item selection
 *
 * @return Items in stable display order, with file metadata or null
 */
export default async function (
  connection: typeof db | Transaction,
  condition: SQL,
): Promise<NoteItemBase[]> {
  return await connection
    .select({
      ...getTableColumns(noteItemsTable),
      file: {
        id: filesTable.id,
        mime: filesTable.mime,
        name: filesTable.name,
        size: filesTable.size,
      },
    })
    .from(noteItemsTable)
    .leftJoin(filesTable, eq(filesTable.id, noteItemsTable.fileId))
    .where(condition)
    .orderBy(asc(noteItemsTable.createdAt), asc(noteItemsTable.id));
}
