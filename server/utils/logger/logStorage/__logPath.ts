import { resolve } from "node:path";

import type { LogCategory } from "~~/shared/types/admin.js";

import { LOG_NAME_PATTERN } from "~~/shared/constants/admin.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import categoryDirectory from "./__categoryDirectory.js";

/**
 * Reject arbitrary filenames even for internal callers.
 *
 * @param category - Server-owned channel
 * @param name - Current or generated archive name
 * @return Absolute log path
 */
export default async function (category: LogCategory, name: string) {
  if (!LOG_NAME_PATTERN.test(name)) {
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid log name",
    });
  }
  return resolve(await categoryDirectory(category), name);
}
