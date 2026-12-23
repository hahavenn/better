/**
 * Assemble one header, block prefix or encrypted block in wire order.
 *
 * @param parts - Binary segments in the order they should appear
 * @return A new buffer containing all segments
 */
export default function (...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((total, b) => total + b.length, 0));
  let offset = 0;

  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }

  return out;
}
