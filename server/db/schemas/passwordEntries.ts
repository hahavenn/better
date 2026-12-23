import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { passwordVaultsTable } from "./passwordVaults.js";

/**
 * Store the committed encrypted rows of a password space.
 *
 * @description
 * The service enforces the entry limit while holding the vault lock. Published
 * rows survive key rotation with their IDs and edit times intact. Deleting the
 * vault removes all of its rows.
 */
export const passwordEntriesTable = pgTable(
  "password_entries",
  {
    /**
     * Server-assigned entry UUID, unique within the vault.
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
     * Data key generation used to encrypt this entry.
     */
    generation: integer().notNull(),
    /**
     * Entry revision authenticated with the ciphertext.
     *
     * @description
     * The service starts entries at one and increments this revision on edit
     * to detect stale writes.
     */
    version: integer().notNull(),

    /**
     * Owning vault. Deleting it purges the associated data.
     */
    spaceId: uuid()
      .notNull()
      .references(() => passwordVaultsTable.spaceId, {
        onDelete: "cascade",
      }),

    /**
     * Creation instant in UTC with millisecond precision.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last edit in UTC with millisecond precision. ID breaks paging ties.
     */
    updatedAt: timestamp().notNull(),
  },
  (t) => [
    primaryKey({
      columns: [
        t.spaceId,
        t.id,
      ],
    }),
    index("password_entry_page").on(t.spaceId, t.generation, t.updatedAt, t.id),
  ],
);
