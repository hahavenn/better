import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import StorageService from "~~/server/services/storage/index.js";

import __getUpload from "./__getUpload.js";

/**
 * Bind the source fingerprint and initialize its disk resource.
 *
 * @description
 * The same tus lock serializes binding, writes, publication and cancellation.
 * Retrying the same identity reuses existing bytes without truncating them.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 * @param value - Full-content fingerprint of the selected source
 *
 * @return Confirmation or an access, expiry, identity or repository error
 */
export default async function (
  userId: string,
  id: string,
  value: string,
): Promise<
  | {
      data: null;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const written = await StorageService.write([], () =>
    storage.exclusive(id, async () => {
      const original = await __getUpload(userId, id);
      if (original.error) {
        return {
          error: original.error,
        };
      }
      const result = await FilesRepository.fingerprint(id, value);
      if (result.error) {
        return {
          error: result.error,
        };
      }
      const row = result.data;
      if (!row) {
        return {
          error: CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "Selected file does not match the original",
          }),
        };
      }
      const exists = await storage.store.getUpload(id).catch(() => null);
      if (
        exists &&
        (exists.metadata?.["owner"] !== userId ||
          exists.metadata?.["reservation"] !== original.data.createdAt)
      ) {
        return {
          error: CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "Resource id is already in use",
          }),
        };
      }
      if (!exists) {
        await storage.create(id, row.size, {
          owner: userId,
          reservation: row.createdAt,
        });
      }
      return {
        data: null,
      };
    }),
  );
  return written.error
    ? {
        error: written.error,
      }
    : written.data;
}
