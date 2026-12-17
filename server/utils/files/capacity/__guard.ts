import { statfs } from "node:fs/promises";
import { Transform } from "node:stream";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import context from "~~/server/utils/files/__filesContext.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import writeContext from "./__writeContext.js";

/**
 * Check actual free space before forwarding each bounded stream chunk.
 *
 * @return Pipeline-owned transform destroyed with the source and destination
 */
export default function () {
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      const policy = writeContext.getStore();
      if (!policy) {
        done(
          Object.assign(new Error(STORAGE_MESSAGES.UNAVAILABLE), {
            code: CustomError.codes.STORAGE,
          }),
        );
        return;
      }
      statfs(context.directory, {
        bigint: true,
      }).then(
        (disk) => {
          if (this.destroyed) {
            done(new Error("Storage write cancelled"));
            return;
          }
          const required =
            ((BigInt(chunk.byteLength) + disk.bsize - 1n) / disk.bsize + 1n) *
            disk.bsize;
          if (
            disk.bavail * disk.bsize <
            BigInt(policy.reserveBytes) + required
          ) {
            done(
              Object.assign(new Error(STORAGE_MESSAGES.DISK), {
                code: CustomError.codes.STORAGE,
              }),
            );
          } else {
            done(null, chunk);
          }
        },
        () =>
          done(
            Object.assign(new Error(STORAGE_MESSAGES.UNAVAILABLE), {
              code: CustomError.codes.STORAGE,
            }),
          ),
      );
    },
  });
}
