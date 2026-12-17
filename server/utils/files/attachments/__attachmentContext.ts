import { join } from "node:path";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import __filesContext from "~~/server/utils/files/__filesContext.js";
import CustomError from "~~/shared/helpers/error/customError.js";

const NAMESPACE_PATTERN = /^[a-zA-Z]+$/;

/**
 * Infrastructure context for one-shot private attachments.
 *
 * @description
 * Active directories are excluded from collection until publication or rollback.
 * This follows the existing single-process storage deployment model.
 */
const ATTACHMENT_CONTEXT = {
  active: new Set<string>(),
  /**
   * Resolve a server-owned namespace or generated parent directory.
   *
   * @param namespace - Private alphabetic directory namespace
   * @param id - Optional parent UUID
   * @return Absolute private storage path
   */
  path(namespace: string, id?: string): string {
    if (
      !NAMESPACE_PATTERN.test(namespace) ||
      (id !== undefined && !UUID_V4_REGEX.test(id))
    ) {
      throw CustomError.create({
        code: CustomError.codes.INVALID,
        message: "Invalid attachment storage identifier",
      });
    }
    return id === undefined
      ? join(__filesContext.directory, namespace)
      : join(__filesContext.directory, namespace, id);
  },
};
export default ATTACHMENT_CONTEXT;
