import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

import NoteFilesRepository from "~~/server/repositories/spaces/values/notes/items/files/index.js";

import FilesService from "~~/server/services/files/index.js";

import __joinUploads from "./__joinUploads.js";

/**
 * Restore unfinished uploads bound to owned notes.
 *
 * @description
 * Generic transfer metadata is joined with the current note location and
 * reserved selection order.
 *
 * @param userId - Authenticated owner
 *
 * @return Notes recovery records or a generic/binding error
 */
export default async function (userId: string): Promise<
  | {
      data: NoteFileUpload[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const [uploads, bindings] = await Promise.all([
    FilesService.list(userId),
    NoteFilesRepository.list(userId),
  ]);
  if (uploads.error) {
    return {
      error: uploads.error,
    };
  }
  if (bindings.error) {
    return {
      error: bindings.error,
    };
  }
  return {
    data: __joinUploads(uploads.data, bindings.data),
  };
}
