import type { RepositoryResult } from "~~/server/types/repository.js";
import type { StorageOverview } from "~~/shared/types/storage.js";

import capacity from "~~/server/utils/files/capacity/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import StorageRepository from "~~/server/repositories/storage/index.js";

import result from "./__result.js";
import state from "./__state.js";

/**
 * Read administrative capacity without caching private filesystem details.
 *
 * @return Settings and statistics, or null statistics when inspection is unavailable
 */
export default async function (): RepositoryResult<StorageOverview> {
  return await result(async () => {
    const overview = await capacity.exclusive(async () => {
      try {
        const current = await state();
        return {
          settings: current.settings,
          capacity: current.capacity,
        };
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === CustomError.codes.STORAGE
        ) {
          return {
            settings: await StorageRepository.getSettings(),
            capacity: null,
          };
        }
        throw error;
      }
    });
    return {
      ...overview,
      databaseBytes: await StorageRepository.databaseSize(),
    };
  });
}
