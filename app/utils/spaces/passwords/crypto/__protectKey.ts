import type { PasswordVaultInitialProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

import context from "~~/shared/helpers/spaces/values/passwords/context.js";

import deriveKey from "./__deriveKey.js";
import encodeBase64 from "./__encodeBase64.js";
import getRandomBytes from "./__getRandomBytes.js";

/**
 * Wrap and verify a data key before saving a master-protected envelope.
 *
 * @param cryptoContextId - Stable identifier created before the space exists
 * @param raw - Caller-owned data key
 * @param master - New master password, used only in the browser
 * @param signal - Lifetime of this operation
 * @return Public wrapping parameters, wrapped key and data key fingerprint
 */
export default async function (
  cryptoContextId: string,
  raw: Uint8Array<ArrayBuffer>,
  master: string,
  signal: AbortSignal,
): Promise<
  Extract<
    PasswordVaultInitialProtection,
    {
      mode: "master";
    }
  >
> {
  if (!master) {
    throw new Error("required");
  }

  const salt = getRandomBytes(16);
  const iv = getRandomBytes(12);
  const key = await deriveKey(master, salt, signal);
  signal.throwIfAborted();

  const params = {
    name: "AES-GCM",
    iv,
    additionalData: context("master", cryptoContextId, encodeBase64(salt)),
  };
  const wrapped = await crypto.subtle.encrypt(params, key, raw);
  const verified = new Uint8Array(
    await crypto.subtle.decrypt(params, key, wrapped),
  );

  try {
    if (!verified.every((value, index) => value === raw[index])) {
      throw new Error("key");
    }

    const fingerprint = encodeBase64(
      new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
    );
    signal.throwIfAborted();

    return {
      mode: "master",
      cryptoContextId,
      fingerprint,
      envelope: {
        v: 1,
        salt: encodeBase64(salt),
        iv: encodeBase64(iv),
        wrapped: encodeBase64(new Uint8Array(wrapped)),
        profile: ARGON_PROFILE,
      },
    };
  } finally {
    verified.fill(0);
  }
}
