import type { RepositoryResult } from "~~/server/types/repository.js";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import writeContext from "~~/server/utils/files/capacity/__writeContext.js";
import capacity from "~~/server/utils/files/capacity/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import admit from "./__admit.js";
import result from "./__result.js";
import state from "./__state.js";

/**
 * Own capacity from admission through complete byte writing and publication.
 *
 * @template T - Write result
 * @param sizes - New one-shot file sizes; empty for already-reserved tus bytes
 * @param operation - Bounded byte write and optional metadata publication
 * @return Operation result; failed or uncertain bytes remain counted by later scans
 */
export default async function <T>(
  sizes: number[],
  operation: () => Promise<T>,
): RepositoryResult<T> {
  return await result(() =>
    capacity.exclusive(async () => {
      const current = await state();
      if (sizes.some((size) => size > current.settings.maxFileBytes)) {
        throw CustomError.create({
          code: CustomError.codes.TOO_LARGE,
          message: STORAGE_MESSAGES.FILE_SIZE,
        });
      }
      admit(
        current,
        sizes.reduce((sum, size) => sum + size, 0),
      );
      return await writeContext.run(
        {
          reserveBytes: current.settings.reserveBytes,
        },
        operation,
      );
    }),
  );
}
