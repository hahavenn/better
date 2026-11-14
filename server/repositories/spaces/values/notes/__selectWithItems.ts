import { asc, eq, type SQL } from "drizzle-orm";

import type db from "~~/server/db/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";

/**
 * Read complete public notes with normalized original metadata.
 *
 * @param connection - Database or current transaction
 * @param condition - Note selection
 *
 * @return Notes and items in stable arrival/display order
 */
export default async function (
  connection: typeof db | Transaction,
  condition: SQL,
): Promise<NoteBaseWithItems[]> {
  const rows = await connection
    .select({
      note: notesTable,
      item: noteItemsTable,
      file: {
        id: filesTable.id,
        mime: filesTable.mime,
        name: filesTable.name,
        size: filesTable.size,
      },
    })
    .from(notesTable)
    .leftJoin(noteItemsTable, eq(notesTable.id, noteItemsTable.noteId))
    .leftJoin(filesTable, eq(filesTable.id, noteItemsTable.fileId))
    .where(condition)
    .orderBy(
      asc(notesTable.createdAt),
      asc(notesTable.id),
      asc(noteItemsTable.createdAt),
      asc(noteItemsTable.id),
    );
  const notes = new Map<string, NoteBaseWithItems>();
  for (const row of rows) {
    let note = notes.get(row.note.id);
    if (!note) {
      note = {
        ...row.note,
        items: [],
      };
      notes.set(note.id, note);
    }
    if (row.item) {
      note.items.push({
        ...row.item,
        file: row.file,
      });
    }
  }
  return [
    ...notes.values(),
  ];
}
