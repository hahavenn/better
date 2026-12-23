import { randomBytes } from "node:crypto";

import type { Transaction } from "~~/server/types/transaction.js";
import type { PasswordVaultInitialProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

import PasswordCrypto from "./__crypto/index.js";

/**
 * Initialize the key envelope in the parent space transaction.
 *
 * @description
 * Master mode accepts a client envelope and fingerprint. Server mode generates
 * a fresh key and clears its buffer after wrapping it.
 * @param tx - Active creation transaction
 * @param spaceId - New parent space
 * @param data - Validated creation parameters
 * @return Successful initialization result
 * @throws A safe error to roll back creation if the server key is unavailable
 */
export default async function (
  tx: Transaction,
  spaceId: string,
  data: PasswordVaultInitialProtection,
) {
  const { cryptoContextId, mode } = data;

  if (data.mode === "master") {
    await PasswordsRepository.runCreateTransaction(tx, {
      cryptoContextId,
      spaceId,
      mode,
      clientEnvelope: data.envelope,
      fingerprint: data.fingerprint,
    });
  } else {
    const key = randomBytes(32);

    try {
      await PasswordsRepository.runCreateTransaction(tx, {
        cryptoContextId,
        spaceId,
        mode,
        serverEnvelope: PasswordCrypto.wrapServerKey(cryptoContextId, key),
        fingerprint: PasswordCrypto.getKeyFingerprint(key).toString("base64"),
      });
    } finally {
      key.fill(0);
    }
  }

  return {
    data: {
      success: true as const,
    },
  };
}
