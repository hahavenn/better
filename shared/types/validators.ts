/**
 * Validator error type for all validators errors
 */
export type ValidatorError = string;

/**
 * Data, that validator returns when successfully validate incoming data
 */
export type ValidatorResult<T> =
  | {
      data: T;
      error?: never;
    }
  | {
      data?: never;
      error: ValidatorError;
    };
