import { lstat, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

import type { LogCategory } from "~~/shared/types/admin.js";

import { LOG_CATEGORIES } from "~~/shared/constants/admin.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import logContext from "./__logContext.js";

/**
 * Prepare a private category directory and reject symlinked directories.
 *
 * @param category - Server-owned channel
 * @return Verified directory inside the current installation's log root
 */
export default async function (category: LogCategory) {
  if (!LOG_CATEGORIES.includes(category)) {
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid log category",
    });
  }
  const directory = resolve(logContext.directory, category);
  await mkdir(logContext.directory, {
    recursive: true,
    mode: 0o700,
  });
  if (!(await lstat(logContext.directory)).isDirectory()) {
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid log root",
    });
  }
  await mkdir(directory, {
    recursive: true,
    mode: 0o700,
  });
  if (!(await lstat(directory)).isDirectory()) {
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid log directory",
    });
  }
  return directory;
}
