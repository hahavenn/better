/**
 * Keep the UI responsive while deriving a key for a vault or backup.
 *
 * @description
 * Run Argon2id off the main thread for one password and salt. The caller
 * terminates the worker when the attempt completes or is cancelled.
 */

import { argon2id } from "hash-wasm";

import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

/**
 * Transfer the key buffer on success and return null on failure to avoid
 * exposing the password or exception details to the UI.
 */
globalThis.onmessage = async ({
  data,
}: MessageEvent<{
  password: Uint8Array;
  salt: Uint8Array;
}>) => {
  try {
    const derived = await argon2id({
      ...ARGON_PROFILE,
      password: data.password,
      salt: data.salt,
      outputType: "binary",
    });
    globalThis.postMessage(derived, {
      transfer: [
        derived.buffer,
      ],
    });
  } catch {
    globalThis.postMessage(null);
  } finally {
    data.password.fill(0);
  }
};
