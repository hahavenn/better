import type z from "zod";

import type ActionLogEntrySchema from "~~/shared/schemas/errorReports/action.js";
import type ErrorReportToCreateSchema from "~~/shared/schemas/errorReports/toCreate.js";

export type ErrorReportRequest = {
  report: ErrorReportToCreate;
  attachments: File[];
};

export type ActionLogEntry = z.output<typeof ActionLogEntrySchema>;
export type ErrorReportToCreate = z.output<typeof ErrorReportToCreateSchema>;
