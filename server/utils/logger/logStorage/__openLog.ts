import { constants } from "node:fs";
import { open } from "node:fs/promises";

import type { AdminInput } from "~~/shared/types/admin.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import logPath from "./__logPath.js";

/**
 * Open a known regular log without following a final symlink.
 *
 * @param input - Requested category and dated file
 * @return Snapshot size in bytes and a handle the caller must close
 */
export default async function (input: AdminInput<"logFile">) {
  const handle = await open(
    await logPath(input.category, input.file),
    constants.O_RDONLY + constants.O_NOFOLLOW + constants.O_NONBLOCK,
  );
  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Log missing",
      });
    }
    return {
      handle,
      size: info.size,
    };
  } catch (error) {
    await handle.close();
    throw error;
  }
}
