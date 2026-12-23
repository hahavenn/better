import join from "./__join.js";

/**
 * Encode a block length or index in the backup's big-endian format.
 *
 * @param value - Unsigned 32-bit integer
 * @return Four bytes in network order
 */
function encodeUint32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);

  return bytes;
}

/**
 * Bind an encrypted block to its header, position, kind and length.
 *
 * @param header - Original file header including the random IV prefix
 * @param index - Unsigned 32-bit block number starting at zero
 * @param type - Metadata, entries or final record
 * @param size - Ciphertext length in bytes including the tag
 * @return Block prefix and AES-GCM parameters
 */
export default function (
  header: Uint8Array<ArrayBuffer>,
  index: number,
  type: number,
  size: number,
) {
  if (index > 0xff_ff_ff_ff) {
    throw new Error("invalid");
  }

  const prefix = join(
    new Uint8Array([
      type,
    ]),
    encodeUint32(size),
  );

  return {
    prefix,
    algorithm: {
      name: "AES-GCM",
      iv: join(header.slice(-8), encodeUint32(index)),
      additionalData: join(header, encodeUint32(index), prefix),
    },
  };
}
