import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NoteFilesRepository from "~~/server/repositories/spaces/values/notes/items/files/index.js";

import FilesService from "~~/server/services/files/index.js";

/**
 * Publish a Notes attachment and return its stable item identity.
 *
 * @description
 * Destination access is checked before publication. Repeated completion returns
 * the existing item and the note's current space.
 *
 * @param userId - Authenticated owner
 * @param id - Upload resource UUID
 *
 * @return Attached item/destination identifiers or a publication/binding error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: {
        itemId: string;
        noteId: string;
        spaceId: string;
      };
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const before = await NoteFilesRepository.list(userId, id);
  if (before.error) {
    return {
      error: before.error,
    };
  }
  if (before.data.length === 0) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note upload not found",
      }),
    };
  }
  const published = await FilesService.finish(userId, id);
  if (published.error) {
    return {
      error: published.error,
    };
  }
  const bindings = await NoteFilesRepository.list(userId, id);
  if (bindings.error) {
    return {
      error: bindings.error,
    };
  }
  const [result] = bindings.data;
  if (!result?.binding.itemId) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note upload not found",
      }),
    };
  }
  return {
    data: {
      itemId: result.binding.itemId,
      noteId: result.binding.noteId,
      spaceId: result.spaceId,
    },
  };
}
