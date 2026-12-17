import { open } from "node:fs/promises";
import { join } from "node:path";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import context from "./__attachmentContext.js";

/**
 * Open a private attachment after its consumer has authorized the reference.
 *
 * @param namespace - Server-owned storage namespace.
 * @param parentId - Server-generated publication directory.
 * @param id - Server-generated file identifier.
 * @param size - Committed byte length to verify against disk.
 * @return Owned file handle; the caller closes it or transfers it to a stream.
 */
export default async function (
  namespace: string,
  parentId: string,
  id: string,
  size: number,
) {
  if (!UUID_V4_REGEX.test(id)) {
    throw CustomError.create({
      code: CustomError.codes.NOT_FOUND,
      message: "Attachment not found",
    });
  }
  const handle = await open(join(context.path(namespace, parentId), id), "r");
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size !== size) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Attachment not found",
      });
    }
    return handle;
  } catch (error) {
    await handle.close();
    throw error;
  }
}
