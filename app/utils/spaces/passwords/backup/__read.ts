import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";

import BACKUP_FORMAT from "./__format.js";
import getBlockParameters from "./__getBlockParameters.js";

/**
 * Read a backup and verify its final counts and exact end of file.
 *
 * @description
 * The visitor may receive authenticated rows before the final block. Publish
 * staged changes only after this function completes successfully.
 * @param file - Local Better backup
 * @param password - Password for the file
 * @param signal - Lifetime of the import pass
 * @param visit - Accepts each decoded record and its one-based number
 */
export default async function (
  file: File,
  password: string,
  signal: AbortSignal,
  visit: (row: unknown, line: number) => Promise<void>,
) {
  let offset = 0;
  let index = 0;
  let count = 0;
  let length = 0;
  let tail = "";

  /**
   * Read an exact byte range and advance the current position.
   *
   * @param size - Number of bytes required by the current field
   * @return Bytes from the current position
   * @throws If the file ends before the requested range
   */
  async function read(size: number) {
    signal.throwIfAborted();

    if (offset + size > file.size) {
      throw new Error("invalid");
    }

    const bytes = new Uint8Array(
      await file.slice(offset, offset + size).arrayBuffer(),
    );
    offset += size;
    signal.throwIfAborted();

    return bytes;
  }

  const header = await read(BACKUP_FORMAT.HEADER_SIZE);

  if (
    !BACKUP_FORMAT.MAGIC.every((b, i) => b === header[i]) ||
    header[6] !== 1 ||
    header[7] !== BACKUP_FORMAT.HEADER_SIZE ||
    header[8] !== 1
  ) {
    throw new Error("invalid");
  }

  const key = await passwordCrypto.deriveKey(
    password,
    header.slice(9, 25),
    signal,
  );
  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  /**
   * Read the next block prefix after the previous payload is consumed.
   *
   * @yields The block type and encrypted length as five bytes
   */
  function* blocks() {
    while (offset < file.size) {
      yield read(5);
    }
  }

  for await (const prefix of blocks()) {
    const type = prefix[0] ?? -1;
    const size = new DataView(prefix.buffer).getUint32(1);

    if (size < 17 || size > BACKUP_FORMAT.BLOCK_SIZE + 16) {
      throw new Error("invalid");
    }

    const { algorithm } = getBlockParameters(header, index++, type, size);
    const plain = await crypto.subtle
      .decrypt(algorithm, key, await read(size))
      .catch(() => {
        throw new Error("invalid");
      });
    signal.throwIfAborted();

    if (index === 1) {
      if (type !== 0 || decoder.decode(plain) !== BACKUP_FORMAT.METADATA) {
        throw new Error("invalid");
      }
    } else if (type === 1) {
      length += plain.byteLength;
      const lines = (
        tail +
        decoder.decode(plain, {
          stream: true,
        })
      ).split("\n");
      tail = lines.pop() ?? "";

      for await (const line of lines) {
        signal.throwIfAborted();
        await visit(JSON.parse(line), ++count);
      }
    } else if (
      type === 2 &&
      offset === file.size &&
      !tail &&
      !decoder.decode() &&
      decoder.decode(plain) ===
        JSON.stringify({
          count,
          length,
        })
    ) {
      return;
    } else {
      throw new Error("invalid");
    }
  }

  throw new Error("invalid");
}
