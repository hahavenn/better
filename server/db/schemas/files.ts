import { sql } from "drizzle-orm";
import { bigint, check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { usersTable } from "./users.js";

/**
 * Published originals shared by one or more note items.
 *
 * @description
 * Original bytes live on the server disk under the file UUID; this table stores
 * their immutable metadata and owner. Unreferenced originals are removed by
 * periodic cleanup.
 */
export const filesTable = pgTable(
  "files",
  {
    /**
     * Original UUID, reused from its tus upload resource.
     */
    id: uuid().primaryKey(),

    /**
     * Full-content fingerprint verified before publication.
     *
     * @description
     * Chained SHA-256 over bounded blocks, used for content identity and HTTP
     * ETag rather than cross-upload deduplication.
     *
     * @see ../../utils/files/fingerprint.ts
     */
    fingerprint: text().notNull(),
    /**
     * Original MIME type used to choose its note-item presentation.
     */
    mime: text().notNull(),
    /**
     * Original filename used for display and download headers.
     *
     * @description
     * Never used as a filesystem path.
     */
    name: text().notNull(),
    /**
     * Original byte length, including zero for an empty file.
     */
    size: bigint({
      mode: "number",
    }).notNull(),

    /**
     * Owner whose deletion cascades to the original metadata.
     *
     * @description
     * Disk cleanup reconciles files left after account deletion. Every
     * referencing note must belong to this owner.
     */
    userId: uuid()
      .notNull()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Publication time as a UTC ISO string with millisecond precision.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last metadata update as a UTC ISO string with millisecond precision.
     *
     * @description
     * Initially equals createdAt; cleanup uses it for the unreferenced-original
     * grace period.
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    check("files_size_nonnegative", sql`${table.size} >= 0`),
    index("files_user_idx").on(table.userId),
  ],
);
