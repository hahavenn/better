import type { FileUploadReservationOptions } from "~~/server/types/files.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  FilesToCreateUploads,
  FileUpload,
} from "~~/shared/types/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import StorageService from "~~/server/services/storage/index.js";

import __consumerAdapterMap from "./__consumers/_.js";
import __describeUpload from "./__describeUpload.js";

/**
 * Reserve a batch of originals with optional feature bindings.
 *
 * @description
 * Reservation and the caller-provided binding callback share one transaction.
 * Input order and repeated reservation identities are preserved.
 *
 * @param userId - Authenticated owner
 * @param input - Original descriptors
 * @param options - Server-owned consumer and transactional binding callback
 *
 * @return Reserved uploads in input order or a registration/repository error
 */
export default async function (
  userId: string,
  input: FilesToCreateUploads,
  options: FileUploadReservationOptions = {
    consumer: null,
  },
): Promise<
  | {
      data: FileUpload[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  if (
    options.consumer !== null &&
    !__consumerAdapterMap.get(options.consumer)
  ) {
    return {
      error: CustomError.create({
        code: CustomError.codes.RETRY,
        message: "File consumer unavailable",
      }),
    };
  }
  const result = await StorageService.reserve(userId, input, () =>
    FilesRepository.create(userId, input, options),
  );
  if (result.error) {
    return {
      error: result.error,
    };
  }
  const uploads = await Promise.all(result.data.map(__describeUpload));
  const data: FileUpload[] = [];
  for (const upload of uploads) {
    if (upload.error) {
      return {
        error: upload.error,
      };
    }
    data.push(upload.data);
  }
  return {
    data,
  };
}
