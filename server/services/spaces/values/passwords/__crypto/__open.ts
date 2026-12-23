import { createDecipheriv } from "node:crypto";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

/**
 * Release plaintext only after checking the authentication tag.
 *
 * @param box - Versioned ciphertext and nonce
 * @param key - Caller-owned AES key
 * @param aad - Expected authenticated context
 * @return Plaintext buffer to clear after use
 */
export default function (
  box: {
    iv: string;
    ciphertext: string;
  },
  key: Buffer,
  aad: Uint8Array,
) {
  if (!box.ciphertext.startsWith("v1.")) {
    throw PASSWORD_ERRORS.UNSUPPORTED_VAULT_FORMAT;
  }

  const data = Buffer.from(box.ciphertext.slice(3), "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(box.iv, "base64"),
    {
      authTagLength: 16,
    },
  );
  cipher.setAAD(aad);
  cipher.setAuthTag(data.subarray(-16));
  const result = cipher.update(data.subarray(0, -16));

  try {
    cipher.final();
    return result;
  } catch {
    result.fill(0);
    throw PASSWORD_ERRORS.CORRUPT_VAULT;
  }
}
