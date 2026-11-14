import { sql } from "drizzle-orm";
import { check, index, pgTable, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { fileUploadsTable } from "./fileUploads.js";
import { noteItemsTable } from "./noteItems.js";
import { notesTable } from "./notes.js";

/**
 * Notes-owned destinations and results of independent file uploads.
 *
 * @description
 * Keeps note lifecycle and ordering outside the generic upload subsystem.
 * Completed bindings disappear with their first published item; other copies
 * retain their own original references.
 */
export const noteFileUploadsTable = pgTable(
  "noteFileUploads",
  {
    /**
     * Independent upload UUID and unique identity of this binding.
     *
     * @description
     * Cancelling or expiring the upload cascades to its Notes destination.
     */
    uploadId: uuid()
      .primaryKey()
      .references(() => fileUploadsTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Original identity captured when replacement was requested.
     *
     * @description
     * This is a historical comparison token, not a live file relationship.
     * It remains available after the old original is collected. Publication
     * compares it to the target's current fileId before changing anything.
     * Null for ordinary attachment creation.
     */
    expectedFileId: uuid(),
    /**
     * Created or replaced item, null until publication succeeds.
     *
     * @description
     * Repeated attachment returns this item. Its deletion cascades to the
     * binding without deleting a shared original or its generic upload record.
     */
    itemId: uuid().references(() => noteItemsTable.id, {
      onDelete: "cascade",
    }),
    /**
     * Stable destination note; its deletion cascades to the binding.
     */
    noteId: uuid()
      .notNull()
      .references(() => notesTable.id, {
        onDelete: "cascade",
      }),
    /**
     * Existing item whose attachment will be replaced.
     *
     * @description
     * Null for ordinary attachment creation. Deleting the target abandons the
     * replacement through a cascade; completed results remain idempotent.
     */
    replaceItemId: uuid().references(() => noteItemsTable.id, {
      onDelete: "cascade",
    }),

    /**
     * Selection-order timestamp as a UTC ISO string with millisecond precision.
     *
     * @description
     * Reserved per note and reused as the item's createdAt, regardless of
     * transfer completion order.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last binding update as a UTC ISO string with millisecond precision.
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    index("note_file_uploads_note_idx").on(table.noteId),
    index("note_file_uploads_item_idx").on(table.itemId),
    index("note_file_uploads_replace_item_idx").on(table.replaceItemId),
    uniqueIndex("note_file_uploads_replacement_idx")
      .on(table.replaceItemId)
      .where(
        sql`${table.itemId} is null and ${table.replaceItemId} is not null`,
      ),
    check(
      "note_file_uploads_replacement_check",
      sql`(${table.expectedFileId} is null) = (${table.replaceItemId} is null)`,
    ),
  ],
);
