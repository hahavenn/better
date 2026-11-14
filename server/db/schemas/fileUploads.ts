import { sql } from "drizzle-orm";
import { bigint, check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { filesTable } from "./files.js";
import { usersTable } from "./users.js";

/**
 * Independent resumable upload reservations and their publication results.
 *
 * @description
 * Offsets and tus metadata live on disk. Consumer-specific destinations belong
 * to their own tables and registered adapters; this table has no dependency on
 * a space type.
 */
export const fileUploadsTable = pgTable(
  "fileUploads",
  {
    /**
     * Reserved resource UUID, reused by the published original.
     */
    id: uuid().primaryKey(),

    /**
     * Registered lifecycle consumer key, null for an independent upload.
     *
     * @description
     * Internal server-owned routing key for access, publication and reference
     * hooks. It never contains an entity identifier.
     */
    consumer: text(),
    /**
     * Source fingerprint, null until bound before transmission.
     *
     * @description
     * Immutable chained SHA-256 identity checked again against the uploaded
     * bytes before publication.
     *
     * @see ../../utils/files/fingerprint.ts
     */
    fingerprint: text(),
    /**
     * Original MIME type retained for publication.
     */
    mime: text().notNull(),
    /**
     * Original display filename; never a filesystem path.
     */
    name: text().notNull(),
    /**
     * Expected original length in bytes, including zero for empty files.
     */
    size: bigint({
      mode: "number",
    }).notNull(),

    /**
     * Published original UUID, null until verification succeeds.
     *
     * @description
     * Retains the idempotent generic completion result. Deleting the original
     * cascades to its completed upload record and consumer bindings.
     */
    fileId: uuid().references(() => filesTable.id, {
      onDelete: "cascade",
    }),
    /**
     * Owner whose deletion cascades to this upload record.
     */
    userId: uuid()
      .notNull()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Reservation time as a UTC ISO string with millisecond precision.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last activity as a UTC ISO string with millisecond precision.
     *
     * @description
     * Determines the seven-day expiry deadline for unpublished resources;
     * refreshed on fingerprint binding and PATCH activity.
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    check("file_uploads_size_nonnegative", sql`${table.size} >= 0`),
    index("file_uploads_owner_idx").on(table.userId, table.fileId),
    index("file_uploads_consumer_idx").on(table.consumer),
    index("file_uploads_file_idx").on(table.fileId),
    index("file_uploads_activity_idx").on(table.updatedAt),
  ],
);
