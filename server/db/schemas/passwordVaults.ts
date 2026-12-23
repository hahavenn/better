import { sql } from "drizzle-orm";
import {
  check,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";

import type { PasswordKeyEnvelope } from "../../../shared/types/spaces/values/passwords/index.js";

import { spacesTable } from "./spaces.js";

/**
 * Store the active key envelope and revisions of a password space.
 *
 * @description
 * The space ID allows one vault per space. The database requires exactly the
 * envelope for the selected mode. The service verifies the key and advances
 * the revisions. Deleting the space removes the vault.
 */
export const passwordVaultsTable = pgTable(
  "password_vaults",
  {
    /**
     * Unique client UUID used to bind encryption before the space has an ID.
     */
    cryptoContextId: uuid().unique().notNull(),

    /**
     * Browser-wrapped data key in master mode. Null in server mode.
     */
    clientEnvelope: jsonb().$type<PasswordKeyEnvelope>(),
    /**
     * SHA-256 of the random data key in Base64, never the master password.
     */
    fingerprint: text().notNull(),
    /**
     * Server-wrapped data key and key ID. Null in master mode.
     */
    serverEnvelope: jsonb().$type<{
      keyId: string;
      iv: string;
      ciphertext: string;
    }>(),

    /**
     * Revision used to reject stale pages and mutations.
     *
     * @default 1
     */
    contentRevision: integer().notNull().default(1),
    /**
     * Generation of the key used for committed entries.
     *
     * @description
     * Re-encrypting the entries advances this value. Rewrapping the same data
     * key leaves it unchanged.
     * @default 1
     */
    generation: integer().notNull().default(1),
    /**
     * Key wrapping mode, either `master` or `server`.
     */
    mode: text({
      enum: [
        "master",
        "server",
      ],
    }).notNull(),
    /**
     * Revision advanced on any protection change to invalidate old views.
     *
     * @default 1
     */
    wrappingRevision: integer().notNull().default(1),

    /**
     * Parent space. All associated secrets are removed on deletion.
     */
    spaceId: uuid()
      .primaryKey()
      .references(() => spacesTable.id, {
        onDelete: "cascade",
      }),
  },
  (t) => [
    check(
      "password_mode_envelope",
      sql`(${t.mode}='master' AND ${t.clientEnvelope} IS NOT NULL AND ${t.serverEnvelope} IS NULL) OR (${t.mode}='server' AND ${t.serverEnvelope} IS NOT NULL AND ${t.clientEnvelope} IS NULL)`,
    ),
  ],
);
