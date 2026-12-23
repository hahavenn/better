/**
 * Derive key bytes in a worker and import a non-extractable AES key.
 *
 * @description
 * The caller owns cancellation. Terminate the worker and release temporary key
 * material on success, failure or abort.
 * @param password - Master password or independent backup password
 * @param salt - Random salt for the selected envelope or file
 * @param signal - Lifetime of this operation
 * @return AES-GCM key for use in this browser
 */
export default async function (
  password: string,
  salt: Uint8Array,
  signal: AbortSignal,
) {
  signal.throwIfAborted();

  const worker = new Worker(
    new URL(
      "../../../../workers/spaces/passwords/argon2.worker.ts",
      import.meta.url,
    ),
    {
      type: "module",
    },
  );
  const bytes = new TextEncoder().encode(password);
  let abort: () => void = () => undefined;

  try {
    const raw = await new Promise<Uint8Array<ArrayBuffer>>(
      (resolve, reject) => {
        abort = () => reject(new DOMException("Cancelled", "AbortError"));
        signal.addEventListener("abort", abort, {
          once: true,
        });
        worker.onerror = () => reject(new Error("kdf"));
        worker.onmessage = (e) =>
          e.data ? resolve(e.data) : reject(new Error("kdf"));
        worker.postMessage(
          {
            password: bytes,
            salt,
          },
          [
            bytes.buffer,
          ],
        );
      },
    );

    try {
      signal.throwIfAborted();
      return await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
        "encrypt",
        "decrypt",
      ]);
    } finally {
      raw.fill(0);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    worker.terminate();

    if (bytes.byteLength > 0) {
      bytes.fill(0);
    }
  }
}
