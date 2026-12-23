import { and, asc, desc, eq, gt, inArray, lt, or } from "drizzle-orm";

import type {
  DbPasswordEntry,
  DbPasswordOperation,
  DbPasswordVault,
} from "~~/server/types/spaces/values/passwords/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { PasswordCommandPayloads } from "~~/shared/types/spaces/values/passwords/index.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import { passwordEntriesTable as entries } from "~~/server/db/schemas/passwordEntries.js";
import { passwordOperationsTable as operations } from "~~/server/db/schemas/passwordOperations.js";
import { passwordPendingEntriesTable as pending } from "~~/server/db/schemas/passwordPendingEntries.js";
import { passwordVaultsTable as vaults } from "~~/server/db/schemas/passwordVaults.js";
import { spacesTable as spaces } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";
import touch from "~~/server/repositories/spaces/__runTouchByIdTransaction.js";

import getPasswordFailure from "./__getPasswordFailure.js";

/**
 * Restrict entry and receipt queries to one locked vault.
 *
 * @param tx - Active database transaction
 * @param spaceId - Verified parent space ID
 * @return Operations valid only for this transaction
 */
function scope(tx: Transaction, spaceId: string) {
  const own = eq(entries.spaceId, spaceId);
  const byId = (id: string) => and(own, eq(entries.id, id));
  const receipt = (id: string) =>
    and(eq(operations.spaceId, spaceId), eq(operations.operationId, id));
  const staged = (id: string) =>
    and(eq(pending.spaceId, spaceId), eq(pending.operationId, id));

  return {
    /**
     * Count committed entries, excluding unpublished batches.
     *
     * @return Number of rows in this vault
     */
    count: () => tx.$count(entries, own),

    /**
     * Read one committed row from the locked vault.
     *
     * @param id - Entry ID
     * @return Encrypted entry, or a not-found error if absent
     */
    async entry(id: string) {
      const [row] = await tx.select().from(entries).where(byId(id));

      if (!row) {
        throw PASSWORD_ERRORS.ENTRY_NOT_FOUND;
      }

      return row;
    },

    /**
     * Read the table, a selection or the remaining rows after a cursor.
     *
     * @description
     * Keep table rows in creation order across edits. Cursor pages must
     * follow the modification time and ID carried by the cursor.
     * @param query - Explicit IDs or an exclusive cursor and sort direction
     * @return Encrypted rows for the requested projection
     */
    page(query: PasswordCommandPayloads["page"]) {
      const { ascending, cursor, ids } = query;
      const isList = query.projection === "list";
      const sortDate = isList ? entries.createdAt : entries.updatedAt;
      const order = ascending ? asc : desc;
      const compare = ascending ? gt : lt;
      const after = cursor
        ? or(
            compare(entries.updatedAt, cursor.updatedAt),
            and(
              eq(entries.updatedAt, cursor.updatedAt),
              compare(entries.id, cursor.id),
            ),
          )
        : undefined;

      return tx
        .select()
        .from(entries)
        .where(and(own, ids ? inArray(entries.id, ids) : after))
        .orderBy(order(sortDate), order(entries.id))
        .limit(MAX_PASSWORD_ENTRIES);
    },

    /**
     * Insert all new encrypted entries in one statement.
     *
     * @param rows - Entries encrypted for this vault
     * @return Pending insert query
     */
    insert: (rows: DbPasswordEntry[]) => tx.insert(entries).values(rows),

    /**
     * Replace only the matching entry of the locked vault.
     *
     * @param row - Encrypted entry with its incremented version
     * @return Pending update query
     */
    update: (row: DbPasswordEntry) =>
      tx.update(entries).set(row).where(byId(row.id)),

    /**
     * Delete the entries whose versions have already been checked.
     *
     * @param ids - Selected entry IDs
     * @return Pending delete query
     */
    remove: (ids: string[]) =>
      tx.delete(entries).where(and(own, inArray(entries.id, ids))),

    /**
     * Read versions for a deletion without loading ciphertext.
     *
     * @param ids - Requested entry IDs
     * @return Matching IDs and versions within this vault
     */
    selectedVersions: (ids: string[]) =>
      tx
        .select({
          id: entries.id,
          version: entries.version,
        })
        .from(entries)
        .where(and(own, inArray(entries.id, ids))),

    /**
     * Load the entire transfer selection under the source vault lock.
     *
     * @param ids - Requested entry IDs
     * @return Encrypted entries belonging to this vault
     */
    selectedEntries: (ids: string[]) =>
      tx
        .select()
        .from(entries)
        .where(and(own, inArray(entries.id, ids))),

    /**
     * Persist revisions and advance the parent modification time together.
     *
     * @param vault - Updated protection and revision metadata
     * @param date - UTC modification time with milliseconds
     */
    async save(vault: DbPasswordVault, date: string) {
      await tx.update(vaults).set(vault).where(eq(vaults.spaceId, spaceId));
      await touch(tx, spaceId, date);
    },

    /**
     * Lock a receipt while resolving retries or staging a batch.
     *
     * @param id - Operation ID in this vault
     * @return Existing receipt or undefined on the first request
     */
    async getOperation(id: string) {
      return (
        await tx.select().from(operations).where(receipt(id)).for("update")
      )[0];
    },

    /**
     * Record a pending batch or a completed mutation for retries.
     *
     * @param operation - New receipt owned by this vault
     * @return Pending insert query
     */
    addOperation: (operation: DbPasswordOperation) =>
      tx.insert(operations).values(operation),

    /**
     * Update the locked receipt as a batch advances.
     *
     * @param operation - Receipt with the latest offset and state
     * @return Pending update query
     */
    saveOperation: (operation: DbPasswordOperation) =>
      tx
        .update(operations)
        .set(operation)
        .where(receipt(operation.operationId)),

    /**
     * Read one batch in stable ID order while rotating the data key.
     *
     * @param offset - Number of entries already staged
     * @return Encrypted rows under the current key
     */
    rotationRows: (offset: number) =>
      tx
        .select()
        .from(entries)
        .where(own)
        .orderBy(entries.id)
        .offset(offset)
        .limit(MAX_PASSWORD_ENTRIES),

    /**
     * Keep staged entries invisible to readers until publication.
     *
     * @param id - Operation that owns the pending rows
     * @param offset - First position of this batch
     * @param rows - Entries encrypted for the target generation
     * @return Pending insert query
     */
    stage: (id: string, offset: number, rows: DbPasswordEntry[]) =>
      tx.insert(pending).values(
        rows.map((row, index) => ({
          ...row,
          operationId: id,
          position: offset + index,
        })),
      ),

    /**
     * Discard unpublished rows after cancellation or publication.
     *
     * @param id - Operation ID scoped to this vault
     * @return Pending delete query
     */
    clear: (id: string) => tx.delete(pending).where(staged(id)),

    /**
     * Publish a complete batch inside the transaction.
     *
     * @description
     * Rotation replaces the old rows. Import appends to the existing set. The
     * caller must clear staging and update revisions before commit.
     * @param operation - Locked receipt with the expected number of rows
     */
    async publish(operation: DbPasswordOperation) {
      if (
        (await tx.$count(pending, staged(operation.operationId))) !==
        operation.total
      ) {
        throw PASSWORD_ERRORS.INCOMPLETE_OPERATION;
      }

      if (operation.kind === "rotate") {
        await tx.delete(entries).where(own);
      }

      await tx.insert(entries).select(
        tx
          .select({
            id: pending.id,
            ciphertext: pending.ciphertext,
            iv: pending.iv,
            generation: pending.generation,
            version: pending.version,
            spaceId: pending.spaceId,
            createdAt: pending.createdAt,
            updatedAt: pending.updatedAt,
          })
          .from(pending)
          .where(staged(operation.operationId)),
      );
    },
  };
}

/**
 * Lock all affected spaces and vaults before running a command.
 *
 * @description
 * Recheck ownership and type inside the transaction. Acquire both sets in ID
 * order so opposite transfers follow the same lock order.
 * @template T - Result of the service callback
 * @param owner - Authenticated user ID
 * @param ids - Source and optional destination IDs
 * @param run - Work scoped to the locked vaults
 * @return Committed callback result or a safe failure after rollback
 */
export default async function <T>(
  owner: string,
  ids: string[],
  run: (
    get: (id: string) => {
      vault: DbPasswordVault;
      store: ReturnType<typeof scope>;
    },
  ) => Promise<T>,
) {
  try {
    const data = await db.transaction(async (tx) => {
      const unique = [
        ...new Set(ids),
      ];
      const parents = await tx
        .select({
          id: spaces.id,
        })
        .from(spaces)
        .where(
          and(
            inArray(spaces.id, unique),
            eq(spaces.userId, owner),
            eq(spaces.type, SPACE_TYPES.PASSWORDS),
          ),
        )
        .orderBy(spaces.id)
        .for("update");

      if (parents.length !== unique.length) {
        throw PASSWORD_ERRORS.SPACE_NOT_FOUND;
      }

      const rows = await tx
        .select()
        .from(vaults)
        .where(inArray(vaults.spaceId, unique))
        .orderBy(vaults.spaceId)
        .for("update");

      return run((id) => {
        const vault = rows.find((row) => row.spaceId === id);

        if (!vault) {
          throw PASSWORD_ERRORS.SPACE_NOT_FOUND;
        }

        return {
          vault,
          store: scope(tx, id),
        };
      });
    });

    return {
      data,
    };
  } catch (error) {
    return getPasswordFailure(error);
  }
}
