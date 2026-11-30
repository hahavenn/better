/**
 * Create a UUID v4 for a browser-owned draft or operation.
 *
 * @description
 * Prefer the native UUID generator. On origins where it is unavailable,
 * use browser cryptographic bytes so ordinary uploads also work over HTTP.
 * Call during client actions, not while rendering SSR or hydration output.
 *
 * @return A UUID v4 compatible with persisted drafts and upload contracts.
 */
export default function () {
  if (typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  // Sixteen cryptographic bytes provide the UUID's 128-bit representation.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  // Reserve the UUID version and variant bits before formatting the bytes.
  bytes[6] = ((bytes[6] ?? 0) % 16) + 64;
  bytes[8] = ((bytes[8] ?? 0) % 64) + 128;
  // Preserve leading zeros before inserting the standard UUID separators.
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
