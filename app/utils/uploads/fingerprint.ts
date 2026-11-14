import fingerprint from "~~/shared/helpers/files/fingerprint.js";

/**
 * Fingerprint every byte without loading the whole file into memory.
 *
 * @description
 * Adapt the selected File to the shared stream algorithm using Web Crypto.
 *
 * @param file - User-selected original
 * @param signal - Cancellation signal
 *
 * @return Server-compatible chained SHA-256 fingerprint
 */
export default async function (
  file: File,
  signal: AbortSignal,
): Promise<string> {
  return await fingerprint(
    file.stream(),
    async (bytes) =>
      new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes)),
    signal,
  );
}
