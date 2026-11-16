import type { ErrorReportRequest } from "~~/shared/types/errorReports.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import {
  ERROR_REPORT_FILE_TOO_LARGE,
  MAX_ERROR_REPORT_FILE_BYTES,
} from "~~/shared/constants/errorReports.js";

import ErrorReportAttachmentsSchema from "~~/shared/schemas/errorReports/attachments.js";

import __toCreate from "./__toCreate.js";

/**
 * Validate a JSON report or a multipart report with optional files.
 *
 * @param body - Parsed transport body, before feature validation
 * @return Validated report and original files, or a validation error
 */
export default function (body: unknown): ValidatorResult<ErrorReportRequest> {
  let report: unknown = body;
  const attachments: File[] = [];
  if (body instanceof FormData) {
    const fields = body.getAll("report");
    if (fields.length !== 1 || typeof fields[0] !== "string") {
      return {
        error: "Expected exactly one JSON report field",
      };
    }
    for (const [name, value] of body) {
      if (name === "files" && typeof value !== "string") {
        attachments.push(value);
      } else if (name !== "report") {
        return {
          error: "Unexpected multipart field",
        };
      }
    }
    try {
      report = JSON.parse(fields[0]);
    } catch {
      return {
        error: "Invalid report JSON",
      };
    }
  }
  if (attachments.some((file) => file.size > MAX_ERROR_REPORT_FILE_BYTES)) {
    return {
      error: ERROR_REPORT_FILE_TOO_LARGE,
    };
  }
  const metadata = ErrorReportAttachmentsSchema.safeParse(
    attachments.map((file) => ({
      mime: file.type || "application/octet-stream",
      name: file.name,
      size: file.size,
    })),
  );
  if (!metadata.success) {
    return {
      error: metadata.error.issues[0]?.message ?? "Invalid attachments",
    };
  }
  const result = __toCreate(report);
  if (result.error) {
    return {
      error: result.error,
    };
  }
  if (!result.data) {
    return {
      error: "Invalid report",
    };
  }
  return {
    data: {
      report: result.data,
      attachments,
    },
  };
}
