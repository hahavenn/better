import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

/**
 * Repository error type for all repositories errors
 */
export type RepositoryError = CustomErrorType;

/**
 * Data, that repository returns when successfully operated with database
 */
export type RepositoryResult<T> = Promise<
  | {
      data: T;
      error?: never;
    }
  | {
      data?: never;
      error: RepositoryError;
    }
>;
