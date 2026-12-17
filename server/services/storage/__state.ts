import { UPLOAD_METADATA_RESERVE_BYTES } from "~~/server/constants/files.js";
import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import capacity from "~~/server/utils/files/capacity/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import StorageRepository from "~~/server/repositories/storage/index.js";

/**
 * Combine durable upload promises with actual bytes without double counting.
 *
 * @param ids - Reservation identities needed to recognize idempotent retries
 * @return Current settings, limits and reservation identities under the caller lock
 */
export default async function (ids: string[] = []) {
  const [settings, rows] = await Promise.all([
    StorageRepository.getSettings(),
    StorageRepository.reservations(ids),
  ]);
  const disk = await capacity.snapshot().catch(() => {
    throw CustomError.create({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.UNAVAILABLE,
    });
  });
  const reservedBytes = rows.reduce((total, row) => {
    if (row.fileId !== null) {
      return total;
    }
    // Promise the original plus bounded tus metadata until publication/cleanup.
    return (
      total +
      Math.max(0, row.size - (disk.sizes.get(row.id) ?? 0)) +
      Math.max(
        0,
        UPLOAD_METADATA_RESERVE_BYTES - (disk.sizes.get(`${row.id}.json`) ?? 0),
      )
    );
  }, 0);
  const committed = disk.usedBytes + reservedBytes;
  if (!Number.isSafeInteger(committed)) {
    throw CustomError.create({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.UNAVAILABLE,
    });
  }
  return {
    settings,
    rows,
    committed,
    capacity: {
      usedBytes: disk.usedBytes,
      reservedBytes,
      diskFreeBytes: disk.diskFreeBytes,
      diskTotalBytes: disk.diskTotalBytes,
      maxStorageBytes: Math.max(
        0,
        Math.min(
          Number.MAX_SAFE_INTEGER,
          disk.usedBytes + disk.diskFreeBytes - settings.reserveBytes,
        ),
      ),
      availableBytes: Math.max(
        0,
        Math.min(
          settings.maxStorageBytes - committed,
          disk.diskFreeBytes - reservedBytes - settings.reserveBytes,
        ),
      ),
    },
  };
}
