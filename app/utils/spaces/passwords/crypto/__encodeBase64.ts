/**
 * Encode a small key, nonce or digest for a JSON request.
 *
 * @param bytes - Binary value
 * @return Standard Base64 representation
 */
export default function (bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}
