import type { RepositoryResult } from "~~/server/types/repository.js";
import type { FilesToCreateUploads } from "~~/shared/types/files.js";

import { UPLOAD_METADATA_RESERVE_BYTES } from "~~/server/constants/files.js";
import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import capacity from "~~/server/utils/files/capacity/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import admit from "./__admit.js";
import result from "./__result.js";
import state from "./__state.js";

/**
 * Admit new durable reservations while recognizing retries of accepted batches.
 *
 * @template T - Repository reservation result
 * @param userId - Authenticated reservation owner
 * @param input - Original descriptors
 * @param operation - Transaction persisting the accepted reservations
 * @return Reservation result without releasing admission before the transaction settles
 */
export default async function <T>(
  userId: string,
  input: FilesToCreateUploads,
  operation: () => RepositoryResult<T>,
): RepositoryResult<T> {
  const checked = await result(() =>
    capacity.exclusive(async () => {
      const current = await state(input.files.map((file) => file.id));
      const fresh = input.files.filter(
        (file) => !current.rows.some((row) => row.id === file.id),
      );
      if (
        current.rows.some(
          (row) =>
            input.files.some((file) => file.id === row.id) &&
            row.userId !== userId,
        )
      ) {
        throw CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Upload not found",
        });
      }
      if (fresh.some((file) => file.size > current.settings.maxFileBytes)) {
        throw CustomError.create({
          code: CustomError.codes.TOO_LARGE,
          message: STORAGE_MESSAGES.FILE_SIZE,
        });
      }
      if (fresh.length > 0) {
        admit(
          current,
          fresh.reduce(
            (sum, file) => sum + file.size + UPLOAD_METADATA_RESERVE_BYTES,
            0,
          ),
        );
      }
      return await operation();
    }),
  );
  return checked.error
    ? {
        error: checked.error,
      }
    : checked.data;
}
