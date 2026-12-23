import type { PasswordEntryToImport } from "~~/shared/types/spaces/values/passwords/index.js";

import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";

import BACKUP_FORMAT from "./__format.js";
import getBlockParameters from "./__getBlockParameters.js";
import join from "./__join.js";

type Bytes = Uint8Array<ArrayBuffer>;

const utf8 = new TextEncoder();

/**
 * Start a versioned backup with an independent key and nonce prefix.
 *
 * @param password - Password chosen for this file
 * @param write - Destination for successive binary chunks
 * @param signal - Lifetime of the export
 * @return Sequential writer. Call finish once to authenticate the totals.
 */
export default async function (
  password: string,
  write: (chunk: Bytes) => Promise<void>,
  signal: AbortSignal,
) {
  const salt = passwordCrypto.getRandomBytes(16);

  // Version, header length in bytes, KDF profile, salt and IV prefix.
  const header = join(
    BACKUP_FORMAT.MAGIC,
    new Uint8Array([
      1,
      BACKUP_FORMAT.HEADER_SIZE,
      1,
    ]),
    salt,
    passwordCrypto.getRandomBytes(8),
  );
  const key = await passwordCrypto.deriveKey(password, salt, signal);

  let index = 0;
  let count = 0;
  let length = 0;

  /**
   * Encrypt one block and write it at the next sequential index.
   *
   * @param type - Metadata, entry data or final totals
   * @param bytes - Encoded plaintext for this block
   */
  async function writeBlock(type: number, bytes: Bytes) {
    signal.throwIfAborted();
    const { prefix, algorithm } = getBlockParameters(
      header,
      index++,
      type,
      bytes.length + 16,
    );
    const encrypted = await crypto.subtle.encrypt(algorithm, key, bytes);
    signal.throwIfAborted();
    await write(join(prefix, new Uint8Array(encrypted)));
  }

  await write(header);
  await writeBlock(0, utf8.encode(BACKUP_FORMAT.METADATA));

  return {
    /**
     * Serialize one page and split it across bounded encrypted blocks.
     *
     * @param rows - Entries in export order, including both timestamps
     */
    async append(rows: PasswordEntryToImport[]) {
      const bytes = utf8.encode(
        rows.map((row) => `${JSON.stringify(row)}\n`).join(""),
      );
      count += rows.length;
      length += bytes.length;

      /**
       * Split a serialized page into blocks without copying its bytes.
       *
       * @yields The next plaintext slice in file order
       */
      function* chunks() {
        for (let i = 0; i < bytes.length; i += BACKUP_FORMAT.BLOCK_SIZE) {
          yield bytes.subarray(i, i + BACKUP_FORMAT.BLOCK_SIZE);
        }
      }

      for await (const chunk of chunks()) {
        await writeBlock(1, chunk);
      }
    },

    /**
     * Authenticate final totals so the reader can detect truncated backups.
     *
     * @return Completion of the final block write
     */
    finish: () =>
      writeBlock(
        2,
        utf8.encode(
          JSON.stringify({
            count,
            length,
          }),
        ),
      ),
  };
}
