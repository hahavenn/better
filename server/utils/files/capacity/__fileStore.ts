import { createWriteStream } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { FileStore } from "@tus/file-store";

import storageError from "~~/server/utils/errors/storageError.js";

import guard from "./__guard.js";

/**
 * Preserve tus offsets while exposing storage failures without automatic retry.
 *
 * @description
 * The upstream file store replaces every pipeline failure with a generic 500.
 * This writer retains partial bytes for HEAD recovery, checks the free reserve
 * per chunk and maps only known capacity failures to tus status 507.
 */
export default class CapacityFileStore extends FileStore {
  /**
   * Append a tus chunk while enforcing the admitted free-space reserve.
   *
   * @param readable - Request-owned source consumed and released by the pipeline
   * @param id - Validated upload resource identity used by the tus handler
   * @param offset - Previously accepted byte offset; existing bytes are retained
   * @return Next accepted offset, or a tus failure preserving partial bytes
   */
  override async write(
    readable: Parameters<FileStore["write"]>[0],
    id: string,
    offset: number,
  ) {
    let received = 0;
    const checked = guard();
    checked.on("data", (chunk: Buffer) => {
      received += chunk.byteLength;
    });
    try {
      await pipeline(
        readable,
        checked,
        createWriteStream(join(this.directory, id), {
          flags: "r+",
          start: offset,
        }),
      );
      return offset + received;
    } catch (error) {
      const failure = storageError(error);
      if (failure) {
        throw Object.assign(new Error(failure.message), {
          status_code: 507,
          body: failure.message,
        });
      }
      throw error;
    }
  }
}
