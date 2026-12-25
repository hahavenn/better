import { v4 } from "uuid";
import { logger } from "#imports";

import type { DbErrorReport } from "~~/server/types/errorReport.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { ErrorReportToCreate } from "~~/shared/types/errorReports.js";

import { ERROR_REPORT_STORAGE_NAMESPACE } from "~~/server/constants/errorReports.js";

import storage from "~~/server/utils/files/attachments/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ErrorReportsRepository from "~~/server/repositories/errorReports/index.js";

import StorageService from "~~/server/services/storage/index.js";

/**
 * Persist a complete report with privately stored optional attachments.
 *
 * @param data - Validated report data received from the client
 * @param files - Validated optional attachment originals
 * @return Created report or a mapped storage/database error
 */
export default async function (
  data: ErrorReportToCreate,
  files: File[] = [],
): RepositoryResult<DbErrorReport> {
  const now = new Date().toISOString();
  const report: DbErrorReport = {
    id: v4(),

    description: data.description,
    route: data.route,
    type: data.type ?? "error",
    value: JSON.stringify(data.actions),

    devicePixelRatio: data.screen.devicePixelRatio,
    screenHeight: data.screen.height,
    screenWidth: data.screen.width,
    status: "new",

    createdAt: now,
  };
  if (files.length === 0) {
    return ErrorReportsRepository.create(report);
  }
  const sources = files.map((file) => ({
    id: v4(),
    file,
  }));
  const attachments = sources.map(({ id, file }) => ({
    id,

    mime: file.type || "application/octet-stream",
    name: file.name,
    size: file.size,

    reportId: report.id,

    createdAt: now,
  }));
  try {
    const written = await StorageService.write(
      files.map((file) => file.size),
      () =>
        storage.publish(
          ERROR_REPORT_STORAGE_NAMESPACE,
          report.id,
          sources,
          async () => {
            const result = await ErrorReportsRepository.create(
              report,
              attachments,
            );
            if (result.error) {
              throw result.error;
            }
            return result;
          },
        ),
    );
    return written.error
      ? {
          error: written.error,
        }
      : written.data;
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }
    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Failed to save report attachments",
      },
    };
  }
}
