import {
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { passwordOperationsTable as operations } from "./passwordOperations.js";

/**
 * Stage encrypted entries until the full batch can be published.
 *
 * @description
 * Staged rows are excluded from normal reads and capacity counts. Publication
 * and cancellation clear the batch. Deleting the operation also removes any
 * unfinished rows.
 */
export const passwordPendingEntriesTable = pgTable(
  "password_pending_entries",
  {
    /**
     * Final entry UUID, preserved during rotation and new on import.
     */
    id: uuid().notNull(),

    /**
     * Version prefix and Base64 AES-GCM ciphertext with its authentication tag.
     */
    ciphertext: text().notNull(),
    /**
     * Random 96-bit nonce encoded in Base64.
     */
    iv: text().notNull(),

    /**
     * Key generation that will own the row after publication.
     */
    generation: integer().notNull(),
    /**
     * Zero-based row position, unique within this operation.
     */
    position: integer().notNull(),
    /**
     * Original revision for rotation or initial revision one for import.
     */
    version: integer().notNull(),

    /**
     * Batch UUID scoped to the owning vault.
     */
    operationId: uuid().notNull(),
    /**
     * Vault portion of the composite foreign key to the operation.
     *
     * @description
     * Deleting the matching operation cascades to its staged entries.
     */
    spaceId: uuid().notNull(),

    /**
     * Creation instant in UTC with millisecond precision.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last edit instant in UTC with millisecond precision.
     */
    updatedAt: timestamp().notNull(),
  },
  (t) => [
    primaryKey({
      columns: [
        t.spaceId,
        t.operationId,
        t.id,
      ],
    }),
    unique("password_pending_position").on(
      t.spaceId,
      t.operationId,
      t.position,
    ),
    foreignKey({
      columns: [
        t.spaceId,
        t.operationId,
      ],
      foreignColumns: [
        operations.spaceId,
        operations.operationId,
      ],
    }).onDelete("cascade"),
  ],
);
