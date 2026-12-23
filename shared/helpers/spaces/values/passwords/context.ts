/**
 * Encode a versioned authentication context shared by browser and server.
 *
 * @param parts - Purpose followed by the ordered identifiers and revisions
 * @return UTF-8 additional authenticated data for AES-GCM
 */
export default function (...parts: (number | string)[]) {
  return new TextEncoder().encode(
    JSON.stringify([
      "better",
      "passwords",
      1,
      ...parts,
    ]),
  );
}
