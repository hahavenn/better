import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Map shared infrastructure failures at an HTTP boundary.
 *
 * @param error - Safe domain error from a service result
 * @return Capacity exhaustion, retryable contention or unexpected failure status
 */
export default function (error: CustomErrorType) {
  switch (error.code) {
    case CustomError.codes.STORAGE: {
      return 507;
    }
    case CustomError.codes.RETRY: {
      return 503;
    }
    default: {
      return 500;
    }
  }
}
