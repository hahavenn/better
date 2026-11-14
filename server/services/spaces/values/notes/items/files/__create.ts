import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NoteFilesToCreateUploads,
  NoteFileUpload,
} from "~~/shared/types/spaces/values/notes/items/files.js";

import { NOTE_FILE_CONSUMER } from "~~/shared/constants/spaces/values/notes/items/files.js";

import NoteFilesRepository from "~~/server/repositories/spaces/values/notes/items/files/index.js";

import FilesService from "~~/server/services/files/index.js";

import __joinUploads from "./__joinUploads.js";

/**
 * Reserve uploads and their Notes destinations atomically.
 *
 * @description
 * The Notes repository creates bindings in the generic reservation transaction.
 * Recovery DTOs preserve the original selection order.
 *
 * @param userId - Authenticated owner
 * @param input - Selected originals and owned destination
 *
 * @return Ordered Notes upload records or a reservation/binding error
 */
export default async function (
  userId: string,
  input: NoteFilesToCreateUploads,
): Promise<
  | {
      data: NoteFileUpload[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const uploads = await FilesService.create(
    userId,
    {
      files: input.files,
    },
    {
      consumer: NOTE_FILE_CONSUMER,
      runCreateTransaction: (tx, rows) =>
        NoteFilesRepository.runCreateTransaction(tx, userId, input, rows),
    },
  );
  if (uploads.error) {
    return {
      error: uploads.error,
    };
  }
  const bindings = await NoteFilesRepository.list(
    userId,
    uploads.data.map((upload) => upload.id),
  );
  if (bindings.error) {
    return {
      error: bindings.error,
    };
  }
  const joined = new Map(
    __joinUploads(uploads.data, bindings.data).map((upload) => [
      upload.id,
      upload,
    ]),
  );
  return {
    data: uploads.data.flatMap((upload) => {
      const destination = joined.get(upload.id);
      return destination
        ? [
            destination,
          ]
        : [];
    }),
  };
}
