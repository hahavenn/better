import type { ErrorReportToCreate } from "~~/shared/types/errorReports.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import ErrorReportToCreateSchema from "~~/shared/schemas/errorReports/toCreate.js";

/**
 * Validate data for creating an error report.
 *
 * @param data - Untrusted request body
 * @return Validated and normalized report data, or the first schema error
 */
export default function (data: unknown): ValidatorResult<ErrorReportToCreate> {
  const parsed = ErrorReportToCreateSchema.safeParse(data);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect error report data",
    };
  }

  return {
    data: parsed.data,
  };
}
