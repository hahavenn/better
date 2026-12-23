import type { PasswordKeyEnvelope } from "~~/shared/types/spaces/values/passwords/index.js";

import context from "~~/shared/helpers/spaces/values/passwords/context.js";

import PasswordKeyEnvelopeSchema from "~~/shared/schemas/spaces/values/passwords/keyEnvelope.js";

import deriveKey from "./__deriveKey.js";

/**
 * Decode a validated envelope field.
 *
 * @param encoded - Base64 string
 * @return Newly allocated bytes
 */
function decodeBase64(encoded: string) {
  return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
}

/**
 * Authenticate a stored envelope before releasing the data key.
 *
 * @param cryptoContextId - Original context bound to the envelope
 * @param box - Stored envelope with an accepted KDF profile
 * @param master - Password entered for this space
 * @param signal - Lifetime of this attempt
 * @return Key bytes the caller must clear when access ends
 */
export default async function (
  cryptoContextId: string,
  box: PasswordKeyEnvelope,
  master: string,
  signal: AbortSignal,
) {
  if (!PasswordKeyEnvelopeSchema.safeParse(box).success) {
    throw new Error("invalid");
  }

  const key = await deriveKey(master, decodeBase64(box.salt), signal);
  signal.throwIfAborted();

  const raw = new Uint8Array(
    await crypto.subtle
      .decrypt(
        {
          name: "AES-GCM",
          iv: decodeBase64(box.iv),
          additionalData: context("master", cryptoContextId, box.salt),
        },
        key,
        decodeBase64(box.wrapped),
      )
      .catch(() => {
        throw new Error("wrong");
      }),
  );

  if (signal.aborted) {
    raw.fill(0);
  }

  signal.throwIfAborted();

  return raw;
}
