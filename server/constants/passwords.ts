import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Fixed public errors for password operations.
 *
 * @description
 * The repository recognizes these code and message pairs after rollback.
 * Never add request values, key material or database diagnostics here.
 */
export const PASSWORD_ERRORS = {
  CORRUPT_VAULT: CustomError.create({
    code: CustomError.codes.FATAL,
    message: "Corrupt vault",
  }),
  ENTRY_NOT_FOUND: CustomError.create({
    code: CustomError.codes.NOT_FOUND,
    message: "Entry not found",
  }),
  EXPECTED_ONE_ENTRY: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Expected one entry",
  }),
  INCOMPLETE_BATCH: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Incomplete batch",
  }),
  INCOMPLETE_OPERATION: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Incomplete operation",
  }),
  INVALID_ACCESS: CustomError.create({
    code: CustomError.codes.INVALID_KEY,
    message: "Invalid access",
  }),
  INVALID_BATCH: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Invalid batch",
  }),
  INVALID_IMPORT: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Invalid import",
  }),
  INVALID_ROTATION: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Invalid rotation",
  }),
  OPERATION_MISMATCH: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Operation mismatch",
  }),
  OPERATION_NOT_FOUND: CustomError.create({
    code: CustomError.codes.NOT_FOUND,
    message: "Operation not found",
  }),
  PROTECTION_CHANGED: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Protection changed",
  }),
  SAME_DESTINATION: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Same destination",
  }),
  SERVER_KEY_UNAVAILABLE: CustomError.create({
    code: CustomError.codes.FATAL,
    message: "Server key unavailable",
  }),
  SPACE_NOT_FOUND: CustomError.create({
    code: CustomError.codes.NOT_FOUND,
    message: "Space not found",
  }),
  STALE_CONTENT: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Stale content",
  }),
  STALE_ENTRY: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Stale entry",
  }),
  STALE_OPERATION: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Stale operation",
  }),
  UNEXPECTED_CURSOR: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Unexpected cursor",
  }),
  UNEXPECTED_OFFSET: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Unexpected offset",
  }),
  UNEXPECTED_OPERATION: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Unexpected operation",
  }),
  UNEXPECTED_RECORDS: CustomError.create({
    code: CustomError.codes.INVALID,
    message: "Unexpected records",
  }),
  UNSUPPORTED_VAULT_FORMAT: CustomError.create({
    code: CustomError.codes.FATAL,
    message: "Unsupported vault format",
  }),
  VAULT_FULL: CustomError.create({
    code: CustomError.codes.CONFLICT,
    message: "Vault full",
  }),
} as const;
