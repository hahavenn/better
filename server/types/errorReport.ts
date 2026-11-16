import type { errorReportAttachmentsTable } from "~~/server/db/schemas/errorReportAttachments.js";
import type { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

export type DbErrorReportAttachment =
  typeof errorReportAttachmentsTable.$inferSelect;

export type DbErrorReport = typeof errorReportsTable.$inferSelect;
