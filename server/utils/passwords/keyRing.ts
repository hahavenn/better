import process from "node:process";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

/**
 * Load a private server wrapping key without logging configuration values.
 *
 * @param id - Stored key ID for reading, or the active ID for new envelopes
 * @return Key ID and decoded buffer the caller must clear after use
 * @throws A safe error for missing or invalid key material
 */
export default function (id = process.env["BETTER_PASSWORDS_ACTIVE_KEK_ID"]) {
  try {
    const keys: unknown = JSON.parse(
      process.env["BETTER_PASSWORDS_KEK_RING"] ?? "",
    );

    if (id && typeof keys === "object" && keys && Object.hasOwn(keys, id)) {
      const encoded: unknown = Reflect.get(keys, id);

      if (typeof encoded === "string") {
        const key = Buffer.from(encoded, "base64");

        if (key.length === 32 && key.toString("base64") === encoded) {
          return {
            key,
            keyId: id,
          };
        }
        key.fill(0);
      }
    }
  } catch {
    /* Never include the environment value in diagnostics. */
  }
  throw PASSWORD_ERRORS.SERVER_KEY_UNAVAILABLE;
}
