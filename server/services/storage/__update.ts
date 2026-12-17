import type { RepositoryResult } from "~~/server/types/repository.js";
import type {
  StorageOverview,
  StorageToUpdate,
} from "~~/shared/types/storage.js";

import capacity from "~~/server/utils/files/capacity/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import StorageRepository from "~~/server/repositories/storage/index.js";

import UsersService from "~~/server/services/users/index.js";

import result from "./__result.js";
import state from "./__state.js";

/**
 * Verify the administrator password and atomically replace the expected policy.
 *
 * @param userId - Administrator already checked against current group memberships
 * @param input - Complete new policy, expected revision and current password
 * @return Persisted settings at the incremented revision and current statistics
 */
export default async function (
  userId: string,
  input: StorageToUpdate,
): RepositoryResult<StorageOverview> {
  return await result(async () => {
    const verified = await UsersService.verifyCurrentPassword(
      userId,
      input.password,
    );
    if (verified.error) {
      throw CustomError.create({
        code:
          verified.error.code === CustomError.codes.INVALID
            ? CustomError.codes.WRONG_PASSWORD
            : verified.error.code,
        message:
          verified.error.code === CustomError.codes.INVALID
            ? "Invalid current password"
            : verified.error.code === CustomError.codes.STORAGE
              ? verified.error.message
              : "Unable to verify password",
      });
    }
    const updated = await capacity.exclusive(async () => {
      const current = await state();
      if (input.revision !== current.settings.revision) {
        throw CustomError.create({
          code: CustomError.codes.CONFLICT,
          message: "Storage settings changed",
        });
      }
      const maxReserveBytes = Math.max(
        0,
        current.capacity.diskFreeBytes - current.capacity.reservedBytes,
      );
      const maxStorageBytes = Math.max(
        0,
        Math.min(
          Number.MAX_SAFE_INTEGER,
          current.capacity.usedBytes +
            current.capacity.diskFreeBytes -
            input.reserveBytes,
        ),
      );
      if (
        input.maxStorageBytes < current.committed ||
        input.maxStorageBytes > maxStorageBytes ||
        input.reserveBytes > maxReserveBytes
      ) {
        throw Object.assign(
          CustomError.create({
            code: CustomError.codes.INVALID,
            message: "Storage limits no longer fit available capacity",
          }),
          {
            data: {
              minStorageBytes: current.committed,
              maxStorageBytes,
              maxReserveBytes,
            },
          },
        );
      }
      const settings = {
        maxFileBytes: input.maxFileBytes,
        maxStorageBytes: input.maxStorageBytes,
        reserveBytes: input.reserveBytes,
        revision: input.revision,
      };
      if (!(await StorageRepository.update(settings))) {
        throw CustomError.create({
          code: CustomError.codes.CONFLICT,
          message: "Storage settings changed",
        });
      }
      return {
        settings: {
          ...settings,
          revision: settings.revision + 1,
        },
        capacity: {
          ...current.capacity,
          maxStorageBytes,
          availableBytes: Math.max(
            0,
            Math.min(
              settings.maxStorageBytes - current.committed,
              current.capacity.diskFreeBytes -
                current.capacity.reservedBytes -
                settings.reserveBytes,
            ),
          ),
        },
      };
    });
    return {
      ...updated,
      databaseBytes: await StorageRepository.databaseSize(),
    };
  });
}
