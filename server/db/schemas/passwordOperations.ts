import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";

import type { PasswordVaultInitialProtection } from "../../../shared/types/spaces/values/passwords/index.js";

import timestamp from "../customTypes/timestamp.js";
import { passwordVaultsTable } from "./passwordVaults.js";

/**
 * Track pending batches and retain receipts for mutation retries.
 *
 * @description
 * The service publishes or cancels pending batches under lock. Cleanup deletes
 * expired operations and cascades to any unpublished rows. Receipts contain no
 * plaintext entries or unwrapped keys.
 */
export const passwordOperationsTable = pgTable(
  "password_operations",
  {
    /**
     * Client UUID reused for retries within the same source vault.
     */
    operationId: uuid().notNull(),

    /**
     * Mutation name checked by the service when replaying a request.
     *
     * @description
     * Only `import` and `rotate` accept batches. Single writes use `create`,
     * `update`, `delete`, `transfer` or `change`.
     */
    kind: text().notNull(),
    /**
     * Replacement key envelope and fingerprint for a pending rotation.
     *
     * @description
     * Null for other operations and after publication or cancellation.
     */
    protection: jsonb().$type<PasswordVaultInitialProtection>(),
    /**
     * Entry ID for create, update or single-entry transfer. Null otherwise.
     */
    resultId: uuid(),

    /**
     * Expected source revision when the operation began.
     */
    contentRevision: integer().notNull(),
    /**
     * Number of staged rows and zero-based index of the next row.
     *
     * @default 0
     */
    offset: integer().notNull().default(0),
    /**
     * Application-managed lifecycle of a receipt.
     *
     * @description
     * A batch accepts rows while `pending` and finishes as `done` or
     * `cancelled`. Single writes create a `done` receipt directly.
     */
    state: text({
      enum: [
        "pending",
        "done",
        "cancelled",
      ],
    }).notNull(),
    /**
     * Expected number of rows for a batch. Zero for single writes.
     */
    total: integer().notNull(),
    /**
     * Protection revision at the start of the operation.
     */
    wrappingRevision: integer().notNull(),

    /**
     * Owning vault. Deleting it purges the associated data.
     */
    spaceId: uuid()
      .notNull()
      .references(() => passwordVaultsTable.spaceId, {
        onDelete: "cascade",
      }),
    /**
     * Destination of a cross-space transfer. Null within one vault.
     *
     * @description
     * Deleting the destination also deletes the transfer receipt.
     */
    targetSpaceId: uuid().references(() => passwordVaultsTable.spaceId, {
      onDelete: "cascade",
    }),

    /**
     * UTC cleanup deadline with millisecond precision.
     *
     * @description
     * The service sets a 24-hour retention period on creation and renews it on
     * batch progress and publication. It does not limit unlocked access.
     */
    expiresAt: timestamp().notNull(),
  },
  (t) => [
    primaryKey({
      columns: [
        t.spaceId,
        t.operationId,
      ],
    }),
    index("password_operation_expiry").on(t.expiresAt),
  ],
);
