import type { DbPasswordVault } from "~~/server/types/spaces/values/passwords/index.js";
import type { PasswordVaultAccess } from "~~/shared/types/spaces/values/passwords/index.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import keyRing from "~~/server/utils/passwords/keyRing.js";
import context from "~~/shared/helpers/spaces/values/passwords/context.js";

import open from "./__open.js";
import verifyKey from "./__verifyKey.js";

/**
 * Resolve and verify a working key for the current protection revision.
 *
 * @param vault - Locked vault
 * @param access - Client revisions and optional unwrapped data key
 * @return Key buffer the caller must clear when the request finishes
 */
export default function (vault: DbPasswordVault, access: PasswordVaultAccess) {
  if (
    vault.mode !== access.mode ||
    vault.generation !== access.generation ||
    vault.wrappingRevision !== access.wrappingRevision
  ) {
    throw PASSWORD_ERRORS.PROTECTION_CHANGED;
  }

  if (vault.mode === "master" && access.dek) {
    return verifyKey(Buffer.from(access.dek, "base64"), vault.fingerprint);
  }

  if (vault.mode === "server" && vault.serverEnvelope && access.dek === null) {
    const { keyId, key } = keyRing(vault.serverEnvelope.keyId);

    try {
      return verifyKey(
        open(
          vault.serverEnvelope,
          key,
          context("server", vault.cryptoContextId, keyId),
        ),
        vault.fingerprint,
      );
    } finally {
      key.fill(0);
    }
  }
  throw PASSWORD_ERRORS.INVALID_ACCESS;
}
