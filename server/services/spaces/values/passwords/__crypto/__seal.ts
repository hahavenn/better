import { createCipheriv, randomBytes } from "node:crypto";

/**
 * Encrypt one value with a fresh nonce and clear the plaintext buffer.
 *
 * @param data - Owned plaintext bytes, cleared even on failure
 * @param key - Caller-owned AES key
 * @param aad - Context authenticated with the value
 * @return Nonce and versioned ciphertext with the authentication tag
 */
export default function (data: Buffer, key: Buffer, aad: Uint8Array) {
  const iv = randomBytes(12);

  try {
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(aad);

    return {
      iv: iv.toString("base64"),
      ciphertext: `v1.${Buffer.concat([
        cipher.update(data),
        cipher.final(),
        cipher.getAuthTag(),
      ]).toString("base64")}`,
    };
  } finally {
    data.fill(0);
  }
}
