import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import CustomError, {
  type CustomErrorType,
} from "~~/shared/helpers/error/customError.js";

/**
 * Recognize bounded storage failure causes without choosing HTTP behavior.
 *
 * @param error - Database, filesystem or application-layer failure
 * @return Safe domain storage failure, or null for unrelated errors
 */
export default function (error: unknown): CustomErrorType | null {
  let current = error;
  for (
    let depth = 0;
    depth < 6 && current && typeof current === "object";
    depth++
  ) {
    if (
      CustomError.check(current) &&
      current.code === CustomError.codes.STORAGE
    ) {
      return current;
    }
    const value = current as {
      /**
       * Untrusted failure code from the current cause-chain entry.
       *
       * @description
       * Compared only with known PostgreSQL or filesystem exhaustion codes.
       */
      code?: unknown;
      /**
       * Nested failure supplied by a database or filesystem wrapper.
       *
       * @description
       * Traversed only within the bounded inspection depth; it is never logged
       * or returned as a raw diagnostic.
       */
      cause?: unknown;
    };
    if (
      value.code === "53100" ||
      value.code === "ENOSPC" ||
      value.code === "EDQUOT"
    ) {
      return CustomError.create({
        code: CustomError.codes.STORAGE,
        message:
          value.code === "53100"
            ? STORAGE_MESSAGES.DATABASE
            : STORAGE_MESSAGES.DISK,
      });
    }
    current = value.cause;
  }
  return null;
}
