import { v4 } from "uuid";

import type { ErrorReportToCreate } from "~~/shared/types/errorReports.js";

import ErrorReportsRepository from "~~/server/repositories/errorReports/index.js";

/**
 * Build and persist an error report.
 *
 * @param data - Validated report data received from the client
 * @return Repository result for the created report
 */
export default function (data: ErrorReportToCreate) {
  return ErrorReportsRepository.create({
    id: v4(),

    description: data.description,
    route: data.route,
    value: JSON.stringify(data.actions),

    devicePixelRatio: data.screen.devicePixelRatio,
    screenHeight: data.screen.height,
    screenWidth: data.screen.width,

    createdAt: new Date().toISOString(),
  });
}
