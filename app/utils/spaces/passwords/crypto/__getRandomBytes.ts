/**
 * Allocate cryptographically random bytes for a key, salt or nonce.
 *
 * @param length - Number of bytes
 * @return A fresh byte array
 */
export default function (length: number) {
  return crypto.getRandomValues(new Uint8Array(length));
}
