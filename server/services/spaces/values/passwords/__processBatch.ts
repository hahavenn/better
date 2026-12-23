import { randomUUID } from "node:crypto";

import type {
  DbPasswordOperation,
  DbPasswordVault,
} from "~~/server/types/spaces/values/passwords/index.js";
import type { PasswordStorage } from "~~/server/types/spaces/values/passwords/storage.js";
import type { PasswordCommand } from "~~/shared/types/spaces/values/passwords/index.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import PasswordCrypto from "./__crypto/index.js";
import ensureCapacity from "./__ensureCapacity.js";
import getReceiptExpiry from "./__getReceiptExpiry.js";

/**
 * Verify the replacement key against the protection staged at the start.
 *
 * @param vault - Current server-managed vault
 * @param operation - Locked rotation receipt
 * @param raw - Base64 replacement key for this request
 * @return Next vault generation and a key the caller must clear
 */
function prepareRotation(
  vault: DbPasswordVault,
  operation: DbPasswordOperation,
  raw: string | null,
) {
  const protection = operation.protection;

  if (
    !raw ||
    vault.mode !== "server" ||
    protection?.mode !== "master" ||
    protection.cryptoContextId !== vault.cryptoContextId ||
    protection.fingerprint === vault.fingerprint
  ) {
    throw PASSWORD_ERRORS.INVALID_ROTATION;
  }

  return {
    key: PasswordCrypto.verifyKey(
      Buffer.from(raw, "base64"),
      protection.fingerprint,
    ),
    vault: {
      ...vault,
      generation: vault.generation + 1,
      wrappingRevision: vault.wrappingRevision + 1,
      mode: protection.mode,
      clientEnvelope: protection.envelope,
      fingerprint: protection.fingerprint,
      serverEnvelope: null,
    },
  };
}

/**
 * Advance a locked import or key rotation without exposing partial rows.
 *
 * @description
 * The receipt tracks the next offset. Commit checks completeness and the
 * original revisions before updating the vault and receipt together.
 * @param command - Batch command for an existing receipt
 * @param vault - Current locked vault
 * @param key - Verified data key owned by the caller
 * @param store - Operations scoped to this vault
 * @param operation - Receipt updated in place
 * @param now - UTC timestamp used for new entries and the parent update
 */
export default async function (
  command: Extract<
    PasswordCommand,
    {
      action: "part" | "commit" | "cancel" | "status";
    }
  >,
  vault: DbPasswordVault,
  key: Buffer,
  store: PasswordStorage,
  operation: DbPasswordOperation,
  now: string,
) {
  if (command.action === "status" || operation.state !== "pending") {
    return;
  }

  if (command.action === "cancel") {
    await store.clear(operation.operationId);
    operation.state = "cancelled";
    operation.protection = null;
    await store.saveOperation(operation);
    return;
  }

  if (
    vault.contentRevision !== operation.contentRevision ||
    vault.wrappingRevision !== operation.wrappingRevision
  ) {
    throw PASSWORD_ERRORS.STALE_OPERATION;
  }

  const rotation =
    operation.kind === "rotate"
      ? prepareRotation(vault, operation, command.body.nextKey)
      : null;

  try {
    if (command.action === "part") {
      const { offset, records } = command.body;

      if (offset < operation.offset) {
        return;
      }

      if (offset !== operation.offset || offset >= operation.total) {
        throw PASSWORD_ERRORS.UNEXPECTED_OFFSET;
      }

      if (rotation && records.length > 0) {
        throw PASSWORD_ERRORS.UNEXPECTED_RECORDS;
      }

      const rows = rotation
        ? (await store.rotationRows(offset)).map((row) =>
            PasswordCrypto.encryptEntry(
              rotation.vault,
              rotation.key,
              {
                id: row.id,
                version: row.version,
                createdAt: row.createdAt,
                updatedAt: row.updatedAt,
              },
              PasswordCrypto.decryptEntry(vault, key, row),
            ),
          )
        : records.map((record) =>
            PasswordCrypto.encryptEntry(
              vault,
              key,
              {
                id: randomUUID(),
                version: 1,
                createdAt: record.createdAt ?? now,
                updatedAt: record.updatedAt ?? now,
              },
              record,
            ),
          );

      if (rows.length === 0 || offset + rows.length > operation.total) {
        throw PASSWORD_ERRORS.INVALID_BATCH;
      }

      await store.stage(operation.operationId, offset, rows);
      operation.offset += rows.length;
    } else {
      if (operation.offset !== operation.total) {
        throw PASSWORD_ERRORS.INCOMPLETE_BATCH;
      }

      if (rotation) {
        Object.assign(vault, rotation.vault);
      } else {
        await ensureCapacity(store, operation.total);
      }

      await store.publish(operation);
      await store.clear(operation.operationId);
      vault.contentRevision++;
      await store.save(vault, now);
      operation.state = "done";
      operation.protection = null;
    }

    operation.expiresAt = getReceiptExpiry();
    await store.saveOperation(operation);
  } finally {
    rotation?.key.fill(0);
  }
}
