import type state from "./__state.js";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Reject writes that cannot honor quota and every outstanding reservation.
 *
 * @param current - Fresh capacity snapshot protected by the coordinator
 * @param extraBytes - Additional promise not yet represented in the snapshot
 * @return Completion when the write fits
 */
export default function (
  current: Awaited<ReturnType<typeof state>>,
  extraBytes = 0,
) {
  if (extraBytes > current.settings.maxStorageBytes - current.committed) {
    throw CustomError.create({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.QUOTA,
    });
  }
  if (
    extraBytes >
    current.capacity.diskFreeBytes -
      current.capacity.reservedBytes -
      current.settings.reserveBytes
  ) {
    throw CustomError.create({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.DISK,
    });
  }
}
