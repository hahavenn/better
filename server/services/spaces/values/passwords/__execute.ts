import { randomUUID } from "node:crypto";

import type { DbPasswordOperation } from "~~/server/types/spaces/values/passwords/index.js";
import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type {
  PasswordCommand,
  PasswordEntryIdentity,
} from "~~/shared/types/spaces/values/passwords/index.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";
import { PASSWORD_BATCH_BYTES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

import PasswordCrypto from "./__crypto/index.js";
import ensureCapacity from "./__ensureCapacity.js";
import getReceiptExpiry from "./__getReceiptExpiry.js";
import getSummary from "./__getSummary.js";
import processBatch from "./__processBatch.js";

/**
 * Reject writes and reads based on an outdated snapshot.
 *
 * @param expected - Revision submitted by the caller
 * @param actual - Current revision under the transaction lock
 * @throws A conflict when the client must refresh its snapshot
 */
function assertRevision(expected: number, actual: number) {
  if (expected !== actual) {
    throw PASSWORD_ERRORS.STALE_CONTENT;
  }
}

/**
 * Reject the entire selection if any entry disappeared or changed.
 *
 * @param requested - Distinct IDs and versions from the client
 * @param stored - Matching rows in the locked source vault
 */
function assertSelection(
  requested: PasswordEntryIdentity[],
  stored: PasswordEntryIdentity[],
) {
  if (stored.length !== requested.length) {
    throw PASSWORD_ERRORS.ENTRY_NOT_FOUND;
  }

  const versions = new Map(
    requested.map((row) => [
      row.id,
      row.version,
    ]),
  );

  if (stored.some((row) => versions.get(row.id) !== row.version)) {
    throw PASSWORD_ERRORS.STALE_ENTRY;
  }
}

/**
 * Authorize a vault command and apply it within a single transaction.
 *
 * @description
 * Check access before serving a projection or a stored receipt. Mutations
 * compare revisions under the vault locks. Transfers also verify access to the
 * destination. Release the working keys on exit.
 * @param owner - Authenticated user ID
 * @param id - Source space ID
 * @param command - Validated command and its matching payload
 * @return Projection, mutation receipt or a safe transaction failure
 */
export default function (owner: string, id: string, command: PasswordCommand) {
  const targetId = command.action === "transfer" ? command.body.target.id : id;

  return PasswordsRepository.transaction(
    owner,
    [
      id,
      targetId,
    ],
    async (get): Promise<PasswordResult> => {
      const { vault, store } = get(id);
      const { access } = command.body;
      const key = PasswordCrypto.unlockVault(vault, access);

      try {
        const now = new Date().toISOString();
        const result: PasswordResult = {
          rows: [],
          summary: await getSummary(vault, store),
          cursor: null,
          offset: 0,
          state: "done",
          id: null,
        };

        if (command.action === "page") {
          assertRevision(access.contentRevision, vault.contentRevision);
          const page = await store.page(command.body);
          const { projection, ids } = command.body;

          if (ids && command.body.cursor) {
            throw PASSWORD_ERRORS.UNEXPECTED_CURSOR;
          }

          if (ids && page.length !== ids.length) {
            throw PASSWORD_ERRORS.ENTRY_NOT_FOUND;
          }

          if (projection === "password" && ids?.length !== 1) {
            throw PASSWORD_ERRORS.EXPECTED_ONE_ENTRY;
          }

          // The table and explicit lookups must be complete even when
          // descriptions exceed the byte target for cursor pages.
          let size = page.length;

          if (projection !== "list" && !ids) {
            let bytes = 0;

            for (const [i, row] of page.entries()) {
              bytes += row.ciphertext.length;

              if (i > 0 && bytes > PASSWORD_BATCH_BYTES) {
                size = i;
                break;
              }
            }
          }

          const last = page[size - 1];

          if (page.length > size && last) {
            result.cursor = {
              updatedAt: last.updatedAt,
              id: last.id,
            };
          }

          result.rows = page.slice(0, size).map((row) => {
            const data = PasswordCrypto.decryptEntry(vault, key, row);

            return {
              id: row.id,
              version: row.version,
              createdAt: row.createdAt,
              updatedAt: row.updatedAt,
              login: projection === "password" ? null : data.login,
              description:
                projection === "list" || projection === "full"
                  ? data.description
                  : null,
              password:
                projection === "full" || projection === "password"
                  ? data.password
                  : null,
            };
          });

          return result;
        }

        const { operationId } = command.body;
        const existing = await store.getOperation(operationId);

        if (existing) {
          if (
            command.action === "part" ||
            command.action === "commit" ||
            command.action === "cancel" ||
            command.action === "status"
          ) {
            if (
              ![
                "rotate",
                "import",
              ].includes(existing.kind)
            ) {
              throw PASSWORD_ERRORS.UNEXPECTED_OPERATION;
            }

            await processBatch(command, vault, key, store, existing, now);
          } else if (
            existing.kind !==
              (command.action === "start"
                ? command.body.kind
                : command.action) ||
            existing.targetSpaceId !== (targetId === id ? null : targetId)
          ) {
            throw PASSWORD_ERRORS.OPERATION_MISMATCH;
          }

          return {
            ...result,
            summary: await getSummary(vault, store),
            state: existing.state,
            offset: existing.offset,
            id: existing.resultId,
          };
        }

        assertRevision(access.contentRevision, vault.contentRevision);

        const operation: DbPasswordOperation = {
          spaceId: id,
          targetSpaceId: targetId === id ? null : targetId,
          operationId,
          kind: command.action,
          contentRevision: vault.contentRevision,
          wrappingRevision: vault.wrappingRevision,
          state: "done",
          expiresAt: getReceiptExpiry(),
          offset: 0,
          total: 0,
          resultId: null,
          protection: null,
        };

        switch (command.action) {
          case "start": {
            const { kind, total, protection: next } = command.body;

            if (kind === "rotate") {
              if (
                vault.mode !== "server" ||
                next?.mode !== "master" ||
                next.cryptoContextId !== vault.cryptoContextId ||
                next.fingerprint === vault.fingerprint ||
                total !== result.summary.count
              ) {
                throw PASSWORD_ERRORS.INVALID_ROTATION;
              }
            } else {
              if (next || !total) {
                throw PASSWORD_ERRORS.INVALID_IMPORT;
              }

              await ensureCapacity(store, total);
            }

            await store.addOperation({
              ...operation,
              kind,
              total,
              protection: next,
              state: "pending",
            });

            return {
              ...result,
              state: "pending",
            };
          }
          case "create": {
            await ensureCapacity(store, 1);
            operation.resultId = randomUUID();
            result.rows = [
              {
                id: operation.resultId,
                createdAt: now,
                updatedAt: now,
                version: 1,
                login: null,
                password: null,
                description: null,
              },
            ];
            await store.insert([
              PasswordCrypto.encryptEntry(
                vault,
                key,
                {
                  id: operation.resultId,
                  createdAt: now,
                  updatedAt: now,
                  version: 1,
                },
                command.body.fields,
              ),
            ]);
            break;
          }
          case "update": {
            const row = await store.entry(command.body.entry.id);
            assertRevision(command.body.entry.version, row.version);
            await store.update(
              PasswordCrypto.encryptEntry(
                vault,
                key,
                {
                  id: row.id,
                  createdAt: row.createdAt,
                  updatedAt: now,
                  version: row.version + 1,
                },
                command.body.fields,
              ),
            );
            operation.resultId = row.id;
            result.rows = [
              {
                id: row.id,
                createdAt: row.createdAt,
                updatedAt: now,
                version: row.version + 1,
                login: null,
                password: null,
                description: null,
              },
            ];
            break;
          }
          case "delete": {
            const { entries } = command.body;
            const ids = entries.map((entry) => entry.id);
            assertSelection(entries, await store.selectedVersions(ids));
            await store.remove(ids);
            break;
          }
          case "transfer": {
            if (command.body.move && targetId === id) {
              throw PASSWORD_ERRORS.SAME_DESTINATION;
            }

            const destination = get(targetId);
            const targetKey = PasswordCrypto.unlockVault(
              destination.vault,
              command.body.target.access,
            );

            try {
              assertRevision(
                command.body.target.access.contentRevision,
                destination.vault.contentRevision,
              );
              const { entries } = command.body;
              await ensureCapacity(destination.store, entries.length);

              const ids = entries.map((entry) => entry.id);
              const selected = await store.selectedEntries(ids);
              assertSelection(entries, selected);

              const copies = selected.map((row) =>
                PasswordCrypto.encryptEntry(
                  destination.vault,
                  targetKey,
                  {
                    id: randomUUID(),
                    createdAt: now,
                    updatedAt: now,
                    version: 1,
                  },
                  PasswordCrypto.decryptEntry(vault, key, row),
                ),
              );
              await destination.store.insert(copies);
              operation.resultId =
                copies.length === 1 ? (copies[0]?.id ?? null) : null;

              if (targetId !== id) {
                destination.vault.contentRevision++;
                await destination.store.save(destination.vault, now);
              }

              if (command.body.move) {
                await store.remove(ids);
              }
            } finally {
              targetKey.fill(0);
            }
            break;
          }
          case "change": {
            if (vault.mode !== "master") {
              throw PASSWORD_ERRORS.PROTECTION_CHANGED;
            }
            vault.wrappingRevision++;
            vault.clientEnvelope = command.body.envelope;
            vault.mode = vault.clientEnvelope ? "master" : "server";
            vault.serverEnvelope = vault.clientEnvelope
              ? null
              : PasswordCrypto.wrapServerKey(vault.cryptoContextId, key);
            break;
          }
          default:
            throw PASSWORD_ERRORS.OPERATION_NOT_FOUND;
        }

        if (
          command.action !== "transfer" ||
          targetId === id ||
          command.body.move
        ) {
          if (command.action !== "change") {
            vault.contentRevision++;
          }

          await store.save(vault, now);
        }

        await store.addOperation(operation);

        return {
          ...result,
          id: operation.resultId,
          summary: await getSummary(vault, store),
        };
      } finally {
        key.fill(0);
      }
    },
  );
}
