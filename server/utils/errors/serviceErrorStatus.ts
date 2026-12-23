import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Resolve a service failure using the endpoint's domain status codes.
 *
 * @param error - Safe domain error from a service result
 * @param statuses - Optional HTTP statuses for this endpoint's domain errors
 * @return Endpoint status or the shared infrastructure fallback
 */
export default function (
  error: CustomErrorType,
  statuses?: Partial<Record<CustomErrorType["code"], number>>,
) {
  switch (error.code) {
    case CustomError.codes.STORAGE: {
      return 507;
    }
    case CustomError.codes.RETRY: {
      return 503;
    }
    default: {
      return statuses?.[error.code] ?? 500;
    }
  }
}
